import type { ManagedProxy, ProxyActor, ProxyStore, ProxyRun, ProxyContext, ProxyInput } from './proxy-management-contracts.js';
/**
 * Target contracts: source/parts/265-fT.js, 266-Vk.js, 268-Yk.js, 293-Uee.js.
 * Empty-run DTOs follow observed target responses. Nonempty worker storage, recovery,
 * and item metadata below are reconstructed from the client's consumers.
 * The target's private quality-test endpoints have not been recovered: never
 * report an invented upload speed or treat connectivity as a quality result.
 */
import { makeId, nowIso } from './schema.js';
import { probeProxy, probeProxyQuality, proxyConnectionUrl } from './proxy-transport.js';

const ACTIVE = new Set(['queued', 'running', 'cancelling']);
const workers = new WeakMap<ProxyStore, Map<string, ReturnType<typeof setTimeout>>>();
const canSeeProxy = (proxy: ManagedProxy, user: ProxyActor) => user.role === 'admin' || proxy.owner_user_id === user.id || proxy.vendor_ids?.includes(user.id);
const canReadRun = (run: ProxyRun, user: ProxyActor) => user.role === 'admin' || run.owner_user_id === user.id;
const publicRun = ({ owner_user_id, items, ...run }: ProxyRun) => run;

function workerMap(store: ProxyStore) {
  if (!workers.has(store)) workers.set(store, new Map());
  return workers.get(store)!;
}

function recount(run: ProxyRun) {
  run.done = run.items.filter(item => ['ok', 'failed', 'slow', 'disabled'].includes(item.state)).length;
  run.ok = run.items.filter(item => item.state === 'ok').length;
  run.failed = run.items.filter(item => ['failed', 'disabled'].includes(item.state)).length;
  run.slow = run.items.filter(item => item.state === 'slow').length;
  run.disabled = run.items.filter(item => item.state === 'disabled').length;
  run.running = run.items.filter(item => item.state === 'running').length;
}

function displayUrl(proxy: ManagedProxy) {
  try {
    const url = new URL(proxyConnectionUrl(proxy));
    url.username = ''; url.password = '';
    return url.toString();
  } catch { return ''; }
}

async function testItem(store: ProxyStore, id: string, proxyId: string) {
  const run = await store.get('proxyTestRuns', id);
  const proxy = await store.get('outboundProxies', proxyId);
  let observation: Record<string, unknown> & { ok: boolean; health_status: string; latency_ms: number | null } = !proxy || proxy.deleted_at
    ? { ok: false, health_status: 'unhealthy', latency_ms: null, error: '代理不存在' }
    : run?.mode === 'quality' ? await probeProxyQuality(proxy) : await probeProxy(proxy);
  if (run!.disable_failed && !observation.ok && proxy && !proxy.deleted_at) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    const current = await store.get('proxyTestRuns', id);
    // Cancellation waits for the current check, but does not start a retry.
    if (current?.status !== 'cancelling') observation = run?.mode === 'quality' ? await probeProxyQuality(proxy) : await probeProxy(proxy);
  }
  await store.transact(state => {
    const current = state.proxyTestRuns.find(row => row.id === id);
    const item = current?.items.find(row => row.proxy_id === proxyId);
    if (!item || !ACTIVE.has(current!.status)) return;
    const saved = state.outboundProxies.find(row => row.id === proxyId && !row.deleted_at);
    const disabled = !observation.ok && current!.disable_failed && current!.status !== 'cancelling' && Boolean(saved);
    const qualitySlow = current!.mode === 'quality' && observation.ok && observation.quality_ok === false;
    const checkedAt = nowIso();
    Object.assign(item, {
      ...observation,
      state: disabled ? 'disabled' : observation.ok ? (qualitySlow ? 'slow' : 'ok') : 'failed',
      error: observation.ok ? (observation.quality_error || null) : (observation.error || '代理测试失败'),
    });
    if (saved) {
      Object.assign(saved, {
        ...(disabled ? { status: 'disabled' } : {}),
        health_status: observation.ok
          ? (qualitySlow && current!.mark_slow_unhealthy ? saved.health_status : 'healthy')
          : 'unhealthy',
        last_test_at: checkedAt, last_test_ok: observation.ok,
        last_test: { ...observation, tested_at: checkedAt },
        last_health_latency_ms: observation.latency_ms ?? null,
        ...(current!.mode === 'quality' ? {
          last_quality_checked_at: observation.quality_checked_at || checkedAt,
          last_quality_upload_kbps: observation.upload_kbps ?? null,
          last_quality_error: observation.quality_error || null,
          last_upstream_latency_ms: observation.upstream_latency_ms ?? null,
        } : {}),
        success_count: (Number(saved.success_count) || 0) + (observation.ok ? 1 : 0),
        fail_count: (Number(saved.fail_count) || 0) + (observation.ok ? 0 : 1),
        updated_at: checkedAt,
      });
    }
    recount(current!);
  });
}

async function executeRun(store: ProxyStore, id: string) {
  const started = await store.transact(state => {
    const run = state.proxyTestRuns.find(row => row.id === id);
    if (!run || !ACTIVE.has(run.status)) return null;
    if (run.status === 'cancelling') {
      run.status = 'cancelled'; run.completed_at = nowIso(); run.running = 0;
      return null;
    }
    run.status = 'running'; run.started_at ||= nowIso();
    for (const item of run.items) if (item.state === 'running') item.state = 'pending';
    recount(run);
    return structuredClone(run);
  });
  if (!started) return;
  async function worker() {
    for (;;) {
      const proxyId = await store.transact(state => {
        const run = state.proxyTestRuns.find(row => row.id === id);
        if (!run || run.status !== 'running') return null;
        const item = run.items.find(row => row.state === 'pending');
        if (!item) return null;
        item.state = 'running'; recount(run);
        return item.proxy_id;
      });
      if (!proxyId) return;
      await testItem(store, id, proxyId);
    }
  }
  // Wait for all in-flight checks before writing the terminal status.
  const outcomes = await Promise.allSettled(Array.from({ length: Math.min(started.concurrency, started.total) }, worker));
  const failure = outcomes.find(value => value.status === 'rejected');
  await store.transact(state => {
    const run = state.proxyTestRuns.find(row => row.id === id);
    if (!run) return;
    recount(run);
    run.status = ['cancelling', 'cancelled'].includes(run.status) ? 'cancelled' : failure ? 'failed' : 'succeeded';
    run.completed_at = nowIso();
    run.running = 0;
    run.error = failure ? failure.reason?.message || '代理测试中断' : null;
    if (run.mode === 'quality') {
      const slowRatio = run.total > 0 ? run.slow / run.total : 0;
      // The shipped UI promises a 30% circuit breaker: a machine-wide upload
      // problem must not mark every otherwise-reachable proxy unhealthy.
      const markSlow = run.mark_slow_unhealthy && slowRatio <= 0.3;
      const markUntil = new Date(Date.now() + 10 * 60_000).toISOString();
      for (const item of run.items) {
        const proxy = state.outboundProxies.find(row => row.id === item.proxy_id && !row.deleted_at);
        if (!proxy) continue;
        if (item.state === 'ok') {
          if (proxy.quality_cooldown_until) {
            delete proxy.quality_cooldown_until;
            if (proxy.health_status === 'unhealthy' && proxy.status === 'active') proxy.health_status = 'healthy';
          }
        } else if (item.state === 'slow' && markSlow) {
          proxy.health_status = 'unhealthy';
          proxy.quality_cooldown_until = markUntil;
          proxy.last_quality_marked_at = run.completed_at;
        }
      }
      run.slow_marking_skipped = run.mark_slow_unhealthy && slowRatio > 0.3;
      run.slow_ratio = slowRatio;
    }
  });
}

function queueRun(store: ProxyStore, id: string) {
  const jobs = workerMap(store);
  if (jobs.has(id)) return;
  const timer = setTimeout(() => {
    void executeRun(store, id).catch(async cause => {
      await store.update('proxyTestRuns', id, run => ({ ...run, status: 'failed', completed_at: nowIso(), running: 0, error: cause?.message || '代理测试中断' })).catch(() => {});
    }).finally(() => jobs.delete(id));
  }, 20);
  jobs.set(id, timer);
}

/** Resume persisted work at server startup, without requiring a page reload. */
export async function resumeProxyTestRuns(store: ProxyStore) {
  for (const run of await store.collection('proxyTestRuns')) if (ACTIVE.has(run.status)) queueRun(store, run.id);
}

export async function startProxyTestRun(ctx: ProxyContext, input: ProxyInput = {}) {
  const { store, u, res, json, error } = ctx;
  if (!u || !['admin', 'vendor'].includes(u.role!)) return error(res, 403, 'forbidden', 'Admin access required');
  await resumeProxyTestRuns(store);
  const mode = input.mode === 'quality' ? 'quality' : 'connectivity';
  const scope = ['selected', 'all', 'active', 'bound'].includes(input.scope as string) ? input.scope as string : 'all';
  const concurrency = Number.isSafeInteger(Number(input.concurrency)) && Number(input.concurrency) > 0 ? Math.min(50, Number(input.concurrency)) : 20;
  const ids = new Set(Array.isArray(input.proxy_ids) ? input.proxy_ids : []);
  const createdAt = nowIso();
  const outcome = await store.transact(state => {
    const existing = state.proxyTestRuns.find(run => run.owner_user_id === u.id && ACTIVE.has(run.status));
    if (existing) return { existing: publicRun(existing) };
    const bound = new Set(state.oauthAccounts.filter(row => !row.deleted_at && row.status !== 'archived').map(row => row.outbound_proxy_id));
    const proxies = state.outboundProxies.filter(proxy => !proxy.deleted_at && canSeeProxy(proxy, u) &&
      (scope === 'selected' ? ids.has(proxy.id) : scope === 'active' ? proxy.status === 'active' : scope === 'bound' ? proxy.status === 'active' && bound.has(proxy.id) : true));
    const run: ProxyRun = {
      id: makeId(), mode, scope, disable_failed: Boolean(input.disable_failed),
      mark_slow_unhealthy: mode === 'quality' && Boolean(input.mark_slow_unhealthy), concurrency,
      status: proxies.length ? 'queued' : 'succeeded', total: proxies.length,
      done: 0, ok: 0, failed: 0, slow: 0, disabled: 0, running: 0, notice: null, error: null,
      requested_by: u.username || '', created_at: createdAt, started_at: null,
      cancel_requested_at: null, completed_at: proxies.length ? null : createdAt,
      owner_user_id: u.id,
      items: proxies.map(proxy => ({ proxy_id: proxy.id, state: 'pending', name: proxy.name || '', display_url: displayUrl(proxy), upload_kbps: null, error: null })),
    };
    state.proxyTestRuns.push(run);
    return { run: publicRun(run) };
  });
  if (outcome.existing) return json(res, 409, { error: '已有进行中的代理测试任务', run: outcome.existing });
  if (ACTIVE.has(outcome.run.status)) queueRun(store, outcome.run.id);
  return json(res, 202, { run: outcome.run });
}

export async function handleProxyTestRuns(ctx: ProxyContext, tail: string[]) {
  const { req, res, store, u, url, json, error, readJson } = ctx;
  if (!u || !['admin', 'vendor'].includes(u.role!)) return error(res, 403, 'forbidden', 'Admin access required');
  await resumeProxyTestRuns(store);
  if (!tail.length && req.method === 'POST') return startProxyTestRun(ctx, await readJson(req));
  if (tail.length === 1 && tail[0] === 'latest' && ['GET', 'HEAD'].includes(req.method!)) {
    const runs = (await store.collection('proxyTestRuns')).filter(run => run.owner_user_id === u.id);
    return json(res, 200, { run: runs.length ? publicRun(runs.at(-1)!) : null });
  }
  if ((tail.length === 1 && ['GET', 'HEAD'].includes(req.method!)) || (tail.length === 2 && tail[1] === 'cancel' && req.method === 'POST')) {
    let id;
    try { id = decodeURIComponent(tail[0]!); } catch { return error(res, 400, 'invalid_request', 'Invalid test run id'); }
    let run = await store.get('proxyTestRuns', id);
    if (!run || !canReadRun(run, u)) return u.role === 'vendor' ? json(res, 403, { error: 'Not available for vendor accounts' }) : error(res, 404, 'not_found', 'Test run not found');
    if (req.method === 'POST') {
      await readJson(req);
      run = await store.update('proxyTestRuns', id, current => {
        if (!ACTIVE.has(current!.status)) return current;
        const timestamp = nowIso();
        return { ...current, status: current.running > 0 ? 'cancelling' : 'cancelled',
          cancel_requested_at: current.cancel_requested_at || timestamp, completed_at: current.running > 0 ? null : timestamp };
      });
      return json(res, 200, { run: publicRun(run) });
    }
    const states = new Set((url.searchParams.get('states') || '').split(',').filter(Boolean));
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 100));
    const items = run.items.filter(item => !states.size || states.has(item.state));
    return json(res, 200, { run: publicRun(run), items: items.slice(0, limit), items_total: items.length });
  }
  return error(res, 405, 'method_not_allowed', 'Unsupported proxy test-run transition');
}
