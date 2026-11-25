import type { ConsoleRecord, ConsoleUsageApiContext, UsageNormalizer } from './console-data-contracts.js';
import { isBlockedRequest } from './request-outcome.js';
import { withoutRequestDetail } from './request-detail.js';

const idOf = (row: ConsoleRecord) => String(row.id ?? row.trace_id ?? '');
const timeOf = (row: ConsoleRecord) => Date.parse(String(row.created_at ?? row.createdAt ?? ''));
const compareIds = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function personalTodayRange(params: URLSearchParams, now = Date.now()): { since: string; until: string } | null {
  if (params.get('preset') !== 'today' || ['since', 'until', 'created_at'].some(key => params.has(key))) return null;
  const offset = 8 * 3600000;
  const since = Math.floor((now + offset) / 86400000) * 86400000 - offset;
  const until = Math.floor(now / 3600000) * 3600000 + 3600000 + 1000;
  return { since: new Date(since).toISOString(), until: new Date(until).toISOString() };
}

/** Individual requests must never pass through billing identity deduplication.
 * SQL applies authorized scope and filters before the single keyset boundary. */
export async function personalRequestLogPage(ctx: ConsoleUsageApiContext, normalize: UsageNormalizer) {
  const { store, u, url, res, json, error } = ctx;
  const params = url.searchParams;
  const rawLimit = Number(params.get('limit') || 100);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(1000, Math.trunc(rawLimit))) : 100;
  const range = params.get('range');
  const today = personalTodayRange(params);
  const rawSince = params.get('created_at') || params.get('since') || today?.since || (range === '7d' ? new Date(Date.now() - 7 * 86400000).toISOString() : range === '30d' ? new Date(Date.now() - 30 * 86400000).toISOString() : range === '24h' ? new Date(Date.now() - 86400000).toISOString() : null);
  const rawUntil = params.get('until') || today?.until || null;
  if ([rawSince, rawUntil].some(value => value !== null && !Number.isFinite(Date.parse(value)))) return error(res, 400, 'invalid_time_range', '日志查询时间格式错误');
  const since = rawSince ? new Date(rawSince).toISOString() : null;
  const until = params.get('created_at') && since ? new Date(Date.parse(since) + 999).toISOString() : rawUntil ? new Date(rawUntil).toISOString() : null;
  const clientId = params.get('client_id');
  const model = params.get('model');
  const owner = params.get('owner_user_id');
  const blocked = params.get('blocked') === 'true';
  // Account ownership only matters to vendors and owner-filtered queries; plain
  // users are scoped by user_id alone, so skip loading the whole collection.
  const needsAccounts = u.role === 'vendor' || !!owner;
  const accounts: ConsoleRecord[] = needsAccounts ? await store.collection('oauthAccounts') : [];
  const byAccount = new Map(accounts.map(account => [account.id, account]));
  const accountId = (row: ConsoleRecord) => row.account_id || row.oauth_account_id;
  const ownerOf = (row: ConsoleRecord) => accountId(row) ? byAccount.get(accountId(row))?.owner_user_id ?? null : row.user_id;
  const visible = (row: ConsoleRecord) => {
    if (u.role === 'admin') return true;
    if (u.role !== 'vendor') return row.user_id === u.id;
    const id = accountId(row);
    if (!id) return row.user_id === u.id;
    const account = byAccount.get(id);
    return !!account && !account.deleted_at && (account.owner_user_id === u.id || u.can_view_pool_accounts === true && !account.owner_user_id);
  };
  const matches = (row: ConsoleRecord) => visible(row)
    && (!since || timeOf(row) >= Date.parse(since)) && (!until || timeOf(row) <= Date.parse(until))
    && (!clientId || row.client_id === clientId) && (!model || (row.request_model || row.model) === model)
    && (!owner || ownerOf(row) === owner) && (!blocked || isBlockedRequest(row));
  let cursorId = (params.get('cursor_id') || params.get('cursor') || '').trim();
  const rawCursorAt = params.get('cursor_at');
  if (cursorId.length > 200 || /[\r\n\0]/.test(cursorId) || rawCursorAt !== null && (!cursorId || !Number.isFinite(Date.parse(rawCursorAt)))) return error(res, 400, 'invalid_cursor', '日志游标格式错误，请刷新后重试');
  let cursorAt = rawCursorAt ? new Date(rawCursorAt).toISOString() : null;
  let fallbackRows: ConsoleRecord[] | undefined;
  if (cursorId && !cursorAt) {
    // Older callers only send an ID. Resolve an authorized anchor before the
    // indexed read; never search for it in the already-filtered next page.
    const anchor = store.get ? await store.get('logs', cursorId) : (fallbackRows = await store.collection('logs')).find(row => idOf(row) === cursorId);
    if (!anchor || !matches(anchor) || !Number.isFinite(timeOf(anchor))) return error(res, 400, 'invalid_cursor', '日志游标已失效，请刷新');
    cursorAt = new Date(timeOf(anchor)).toISOString();
  }
  if (uuid.test(cursorId)) cursorId = cursorId.toLowerCase();
  let accountIds: string[] | null = null;
  let unassignedUserId: string | null = null;
  const userId = u.role === 'admin' || u.role === 'vendor' ? null : String(u.id);
  if (u.role === 'vendor' || owner) {
    accountIds = accounts.filter(account => (u.role !== 'vendor' || !account.deleted_at) && (!owner || account.owner_user_id === owner)
      && (u.role !== 'vendor' || account.owner_user_id === u.id || u.can_view_pool_accounts === true && !account.owner_user_id)).map(account => String(account.id));
    unassignedUserId = u.role === 'vendor' ? !owner || owner === u.id ? String(u.id) : null : owner;
  }
  const filters = { ...(model ? { exactModel: model } : {}), ...(blocked ? { status: 'blocked' } : {}) };
  const query = { since, until, userId, clientId, accountIds, unassignedUserId, filters, cursorAt, cursorId: cursorId || null, limit: limit + 1 };
  const raw = store.historyWindow ? await store.historyWindow('logs', query) : fallbackRows ?? await store.collection('logs');
  let rows = raw.filter(matches);
  if (!store.historyWindow && cursorAt) rows = rows.filter(row => timeOf(row) < Date.parse(cursorAt!) || timeOf(row) === Date.parse(cursorAt!) && idOf(row) < cursorId);
  rows.sort((a, b) => timeOf(b) - timeOf(a) || compareIds(idOf(b), idOf(a)));
  const [clients, groups] = await Promise.all([store.collection('clients'), store.collection('groups')]);
  const groupById = new Map(groups.map(group => [group.id, group]));
  const clientById = new Map(clients.map(client => [client.id, client]));
  const multiplier = (row: ConsoleRecord) => Number(groupById.get(clientById.get(row.client_id)?.group_id)?.cost_multiplier) || 1;
  const items = rows.slice(0, limit).map(row => withoutRequestDetail(normalize(row, multiplier(row))));
  const last = items.at(-1);
  return json(res, 200, { items, cursor: rows.length > limit && last ? { createdAt: last.created_at, id: last.id ?? last.trace_id } : null });
}
