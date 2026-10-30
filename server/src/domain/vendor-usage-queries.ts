import type { BackendRecord } from '../services/backend-contracts.js';
import type { UsageQueryStore, UsageQueryContext, UsageQuery, UsageQueryInput, UsageQueryResult } from './vendor-usage-contracts.js';
import type { NormalizedConsoleLog } from './console-data-contracts.js';
type UsageRow = Omit<NormalizedConsoleLog, 'cost' | 'total_tokens'> & BackendRecord & {cost: unknown; total_tokens: unknown};
/**
 * Task contract consumed by source/parts/612-Sbe.js.
 * The local worker/persistence design is reconstructed; the DTO and observed
 * transitions come from target requests, not the private target backend source.
 */
import { makeId, nowIso } from './schema.js';
import { consoleLog, consoleUsageRows } from './console-data.js';

const TTL = 24 * 3600000;
const SIZE = 100;
const GRANULARITIES: Record<string, number> = { day: 86400000, hour: 3600000, minute: 60000 };
const workers = new WeakMap<UsageQueryStore, Map<string, NodeJS.Timeout>>();
const number = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const pageNumber = (value: string | null) => value === null ? 1 : /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;

// The target returns decimal strings. Add scaled integers to avoid exposing
// JavaScript floating-point artifacts such as 0.30000000000000004.
function decimal(value: unknown) {
  const match = String(value ?? 0).match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match || !(match[2] || match[3])) return { units: 0n, scale: 0 };
  let scale = (match[3] || '').length - Number(match[4] || 0);
  let units = BigInt((match[2] || '0') + (match[3] || '')) * (match[1] === '-' ? -1n : 1n);
  if (scale < 0) { units *= 10n ** BigInt(-scale); scale = 0; }
  return { units, scale };
}

function sumDecimal(values: unknown[]) {
  const parts = values.map(decimal), scale = Math.max(0, ...parts.map(value => value.scale));
  const units = parts.reduce((sum, value) => sum + value.units * 10n ** BigInt(scale - value.scale), 0n);
  if (!units) return '0';
  let text = (units < 0n ? -units : units).toString().padStart(scale + 1, '0');
  if (scale) text = `${text.slice(0, -scale)}.${text.slice(-scale)}`.replace(/0+$/, '').replace(/\.$/, '');
  return `${units < 0n ? '-' : ''}${text}`;
}

function publicTask(row: BackendRecord) {
  const { result, owner_user_id, actor_role, actor_vendor_role, ...task } = row;
  return task;
}

function pageResult(result: UsageQueryResult | undefined, page = 1, accountPage = 1) {
  if (!result) return undefined;
  return { ...result, page, account_page: accountPage, days: result.days.slice((page - 1) * SIZE, page * SIZE), accounts: result.accounts.slice((accountPage - 1) * SIZE, accountPage * SIZE) };
}

function aggregate(rows: UsageRow[]) {
  const modelCost = (model: string) => sumDecimal(rows.filter(row => String(row.request_model || '').toLowerCase().includes(model)).map(row => row.cost));
  return {
    cost: sumDecimal(rows.map(row => row.cost)),
    tokens: sumDecimal(rows.map(row => row.total_tokens)),
    requests: rows.reduce((sum, row) => sum + number(row.request_count ?? 1), 0),
    model_usage: { opus: Number(modelCost('opus')), fable: Number(modelCost('fable')) },
  };
}

function bucketLabel(timestamp: number, granularity: string) {
  const width = GRANULARITIES[granularity]!;
  const start = Math.floor((timestamp + 28800000) / width) * width - 28800000;
  const local = new Date(start + 28800000).toISOString();
  return granularity === 'day' ? local.slice(0, 10) : `${local.slice(0, 19)}+08:00`;
}

async function computeResult(store: UsageQueryStore, task: UsageQuery): Promise<UsageQueryResult> {
  const vendors = await store.collection('vendors');
  const owners = new Set([task.owner_user_id]);
  if (task.actor_role === 'vendor' && task.actor_vendor_role === 'agent') {
    const members = vendors.filter((vendor) => !vendor.deleted_at && vendor.agent_id === task.owner_user_id);
    const memberIds = new Set(members.map((vendor) => vendor.id));
    for (const vendor of members) owners.add(vendor.id);
    for (const vendor of vendors) if (!vendor.deleted_at && memberIds.has(vendor.parent_vendor_id)) owners.add(vendor.id);
  } else if (task.actor_role === 'vendor' && task.actor_vendor_role === 'admin') {
    for (const vendor of vendors) if (!vendor.deleted_at && vendor.parent_vendor_id === task.owner_user_id) owners.add(vendor.id);
  }
  const input = task.input;
  const since = input.range === 'all' ? -Infinity : Date.parse(input.since as string);
  const until = input.range === 'all' ? Infinity : Date.parse(input.until as string);
  const accounts = new Map((await store.collection('oauthAccounts')).map(row => [row.id, row]));
  const rows = (await consoleUsageRows(store, { normalize: (row): UsageRow => ({
    ...consoleLog(row),
    cost: row.cost ?? row.cost_usd ?? row.spend_usd ?? '0',
    total_tokens: row.total_tokens ?? sumDecimal([row.input_tokens, row.output_tokens, row.cache_read_input_tokens, row.cache_creation_input_tokens]),
  }) })).filter(row => {
    const timestamp = Date.parse(row.created_at as string);
    if (!Number.isFinite(timestamp) || timestamp < since || timestamp > until) return false;
    const account = accounts.get(row.account_id);
    if (row.account_id && !account && task.actor_role !== 'admin') return false;
    const rowOwner = account?.owner_user_id ?? (row.account_id ? null : row.user_id);
    if (task.actor_role !== 'admin' && !owners.has(rowOwner)) return false;
    return !input.owner_user_id || rowOwner === input.owner_user_id;
  });
  const buckets = new Map<string, UsageRow[]>(), byAccount = new Map<string, UsageRow[]>();
  for (const row of rows) {
    const day = bucketLabel(Date.parse(row.created_at as string), input.granularity);
    if (!buckets.has(day)) buckets.set(day, []);
    buckets.get(day)!.push(row);
    const id = (row.account_id || 'unassigned') as string;
    if (!byAccount.has(id)) byAccount.set(id, []);
    byAccount.get(id)!.push(row);
  }
  return {
    totals: aggregate(rows),
    days: [...buckets].sort(([a], [b]) => a.localeCompare(b)).map(([day, bucket]) => ({ day, ...aggregate(bucket) })),
    accounts: [...byAccount].map(([account_id, accountRows]) => ({ ...aggregate(accountRows), account_id, name: accounts.get(account_id)?.name || accounts.get(account_id)?.email || account_id })).sort((a, b) => Number(b.cost) - Number(a.cost) || a.account_id.localeCompare(b.account_id)),
    bucket_count: buckets.size, account_count: byAccount.size, page_size: SIZE,
  };
}

function workerMap(store: UsageQueryStore) {
  if (!workers.has(store)) workers.set(store, new Map());
  return workers.get(store)!;
}

function queueTask(store: UsageQueryStore, id: string) {
  const jobs = workerMap(store);
  if (jobs.has(id)) return;
  const timer = setTimeout(() => {
    void (async () => {
      const task = await store.get('vendorUsageQueries', id);
      if (!task || !['queued', 'running'].includes(task.status)) return;
      const running = await store.update('vendorUsageQueries', id, old => old.status === 'cancelled' ? old : ({ ...old, status: 'running', started_at: old.started_at || nowIso() }));
      if (running.status === 'cancelled') return;
      const result = await computeResult(store, running);
      await store.update('vendorUsageQueries', id, old => old.status === 'running' ? ({ ...old, status: 'succeeded', completed_at: nowIso(), error: null, result }) : old);
    })().catch(async cause => {
      await store.update('vendorUsageQueries', id, old => ['queued', 'running'].includes(old.status) ? ({ ...old, status: 'failed', completed_at: nowIso(), error: cause?.message || '查询失败' }) : old).catch(() => {});
    }).finally(() => jobs.delete(id));
  }, 20);
  jobs.set(id, timer);
}

export async function handleVendorUsageQueries(ctx: UsageQueryContext, tail: string[]) {
  const { req, res, store: repository, u, json, error, readJson, url } = ctx;
  const store = repository as unknown as UsageQueryStore;
  const method = req.method as string;
  // Target parity (probed 2026-10-25): vendors may start (POST) and poll one
  // task, but the bare collection list is supplier-forbidden.
  if (!tail.length && ['GET', 'HEAD'].includes(method) && u?.role === 'vendor') {
    return json(res, 403, { error: 'Not available for vendor accounts' });
  }
  for (const row of await store.collection('vendorUsageQueries')) {
    if (Date.parse(row.created_at as string) < Date.now() - TTL) await store.remove('vendorUsageQueries', row.id);
    else if (['queued', 'running'].includes(row.status)) queueTask(store, row.id);
  }
  if (!tail.length && method === 'POST') {
    const body = await readJson(req);
    const granularity = (body.granularity || 'day') as string;
    if (!Object.hasOwn(GRANULARITIES, granularity)) return json(res, 400, { error: '统计粒度须为按天、按小时或按分钟' });
    let since = Date.parse(body.since as string), until = Date.parse(body.until as string);
    if (body.range !== 'all' && !Number.isFinite(since) && !Number.isFinite(until)) {
      // The target defaults an omitted range to the trailing seven calendar
      // days in local time, inclusive of today.
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      since = start.getTime();
      until = end.getTime() - 1000;
    }
    if (body.range !== 'all' && (!Number.isFinite(since) || !Number.isFinite(until))) return json(res, 400, { error: '请填写有效的开始时间和结束时间' });
    if (since > until) [since, until] = [until, since];
    const vendors = await store.collection('vendors');
    const owners = new Set([u.id]);
    if (u.role === 'vendor' && u.vendor_role === 'agent') {
      const members = vendors.filter((vendor) => !vendor.deleted_at && vendor.agent_id === u.id);
      const memberIds = new Set(members.map((vendor) => vendor.id));
      for (const vendor of members) owners.add(vendor.id);
      for (const vendor of vendors) if (!vendor.deleted_at && memberIds.has(vendor.parent_vendor_id)) owners.add(vendor.id);
    } else if (u.role === 'vendor' && u.vendor_role === 'admin') {
      for (const vendor of vendors) if (!vendor.deleted_at && vendor.parent_vendor_id === u.id) owners.add(vendor.id);
    }
    const owner = body.owner_user_id ? String(body.owner_user_id) : null;
    if (owner && u.role !== 'admin' && !owners.has(owner)) return error(res, 403, 'forbidden', 'Cannot query this vendor');
    const createdAt = nowIso();
    const input: UsageQueryInput = body.range === 'all' ? { range: 'all', granularity } : { since: new Date(since).toISOString(), until: new Date(until).toISOString(), granularity };
    if (owner) input.owner_user_id = owner;
    const task: UsageQuery = { id: makeId(), input, status: 'queued', created_at: createdAt, started_at: null, completed_at: null, expires_at: new Date(Date.parse(createdAt) + TTL).toISOString(), error: null, owner_user_id: u.id, actor_role: u.role, actor_vendor_role: u.vendor_role || null };
    const outcome = await store.transact(state => {
      const existing = state.vendorUsageQueries.find(row => row.owner_user_id === u.id && ['queued', 'running'].includes(row.status));
      if (existing) return { existing: existing.id };
      state.vendorUsageQueries.push(task);
      return { task };
    });
    if (outcome.existing) return json(res, 409, { error: '已有查询任务，请等待完成或先取消', task_id: outcome.existing });
    queueTask(store, task.id);
    return json(res, 202, { task: publicTask(task) });
  }
  if (tail.length === 1 && ['GET', 'HEAD', 'DELETE'].includes(method)) {
    let id;
    try { id = decodeURIComponent(tail[0]!); } catch { return error(res, 400, 'invalid_request', 'Invalid query id'); }
    const task = await store.get('vendorUsageQueries', id);
    // Target parity (probed 2026-10-25): a missing task is 404 for every role;
    // only the collection listing is supplier-forbidden.
    if (!task || (task.owner_user_id !== u.id && u.role !== 'admin')) return json(res, 404, { error: '查询任务不存在或已过期' });
    if (method === 'DELETE') {
      const cancelled = await store.transact(state => {
        const current = state.vendorUsageQueries.find(row => row.id === id);
        if (!current || !['queued', 'running'].includes(current.status)) return false;
        current.status = 'cancelled'; current.completed_at = nowIso(); delete current.result;
        return true;
      });
      return json(res, 200, { cancelled });
    }
    const page = pageNumber(url.searchParams.get('page')), accountPage = pageNumber(url.searchParams.get('account_page'));
    if (page === null || accountPage === null) return json(res, 400, { error: '页码无效' });
    return json(res, 200, { task: publicTask(task), ...(task.result ? { result: pageResult(task.result, page, accountPage) } : {}) });
  }
  return error(res, 405, 'method_not_allowed', 'Unsupported vendor usage query transition');
}
