import type { BackendRepository } from '../services/backend-contracts.js';
import type { WorkerRecord, WorkerState, WorkerStore, WorkerItemOptions, WorkerQueueOptions, WorkerOptions, WorkerItemResult, WorkerQueueResult } from './onboarding-worker-contracts.js';
const failure = (cause: unknown) => cause as { message?: unknown; code?: unknown } | null | undefined;
import { openSecret } from "./integrations.js";
import { importClaudeBatch, resolveAccountProxy } from "./claude-onboarding.js";
import { consoleUsageRows } from "./console-data.js";
import { probeProxy } from "./proxy-transport.js";
import { makeId, withTimestamps } from "./schema.js";

const DEFAULT_INTERVAL_MS = 5_000;
const DEFAULT_CONCURRENCY = 1;
const MAX_CONCURRENCY = 32;
const STALE_ITEM_MS = 15 * 60_000;
const WORKER_STATE: WorkerState = {
  enabled: false,
  running: false,
  started_at: null,
  last_tick_at: null,
  last_error: null,
  processed: 0,
  succeeded: 0,
  failed: 0,
};

const now = () => new Date().toISOString();
const asInt = (value: unknown, fallback: number, min = 1, max = Number.MAX_SAFE_INTEGER) => {
  const n = Number(value);
  return Number.isSafeInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const asNumber = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : null;
const envFalse = (value: unknown) => ["0", "false", "off", "no", "disabled"].includes(String(value ?? "").trim().toLowerCase());

export function onboardingWorkerStatus() { return { ...WORKER_STATE }; }

function taskEnabled(task: WorkerRecord | null | undefined) { return task && task.enabled !== false; }
function taskIntervalMs(task: WorkerRecord | null | undefined) { return Math.max(10_000, asInt(task?.check_interval_seconds, 60, 10, 86_400) * 1000); }
function taskBatchSize(task: WorkerRecord) { return asInt(task?.batch_size, 1, 1, 500); }
function compare(value: number, operator: unknown, threshold: unknown) {
  const n = asNumber(threshold);
  if (n === null) return true;
  return String(operator || "gt") === "lt" ? value < n : value > n;
}

async function conditionSatisfied(store: WorkerStore, task: WorkerRecord, pendingCount: number) {
  const batchSize = taskBatchSize(task);
  const nowMs = Date.now();
  if (pendingCount < batchSize) return false;
  const accounts = await store.collection("oauthAccounts");
  const available = accounts.filter((row) => {
    if (row.deleted_at || row.status !== "active" || ["unhealthy", "revoked", "token_error", "identity_verification_required", "failed"] .includes(row.health_status as string)) return false;
    const cooldown = Date.parse(row.cooldown_until ?? row.stats?.cooldown_until ?? "");
    return Number.isFinite(cooldown) ? cooldown <= nowMs : row.stats?.cooldown !== true;
  }).length;
  // Global demand includes requests served by accounts that have since become
  // unhealthy, and in-flight work on draining accounts. Do not filter it down
  // to the currently available pool or reuse stale captured stats.rpm values.
  let rpm = 0;
  if (task.min_rpm !== null && task.min_rpm !== undefined && task.min_rpm !== "") {
    // Only the last minute counts towards RPM.
    const rows = await consoleUsageRows(store, { since: new Date(nowMs - 60_000).toISOString() });
    rpm = rows.reduce((count, row) => {
      const at = Date.parse((row.created_at || "") as string);
      return count + (at > nowMs - 60_000 && at <= nowMs ? Math.max(0, asNumber(row.request_count ?? 1) ?? 0) : 0);
    }, 0);
  }
  const concurrent = accounts.reduce((sum, row) => sum + (Array.isArray(row.gateway_leases)
    ? row.gateway_leases.filter((lease) => lease?.id && Number(lease.expires_at) > nowMs).length
    : Math.max(0, asNumber(row.active_concurrency) ?? 0)), 0);
  // Queue depth is a mandatory guard for every rule. `condition_mode` only
  // controls the optional account/RPM/concurrency predicates shown in the UI.
  const conditions = [];
  if (task.min_available_accounts !== null && task.min_available_accounts !== undefined && task.min_available_accounts !== "") {
    conditions.push(compare(available, task.available_accounts_operator ?? "lt", task.min_available_accounts));
  }
  if (task.min_rpm !== null && task.min_rpm !== undefined && task.min_rpm !== "") {
    conditions.push(compare(rpm, task.rpm_operator, task.min_rpm));
  }
  if (task.request_concurrency !== null && task.request_concurrency !== undefined && task.request_concurrency !== "") {
    conditions.push(compare(concurrent, task.request_concurrency_operator, task.request_concurrency));
  }
  if (!conditions.length) return true;
  return task.condition_mode === "any" ? conditions.some(Boolean) : conditions.every(Boolean);
}

function taskDue(task: WorkerRecord, at = Date.now()) {
  const last = Date.parse(task?.last_run_at || "");
  return !Number.isFinite(last) || at - last >= taskIntervalMs(task);
}

function manualTaskFor(item: WorkerRecord | null | undefined): WorkerRecord | null {
  const config = item?.config && typeof item.config === "object" ? item.config : {};
  // The console allows an operator to leave a key unassociated and configure
  // it later from the queue drawer.  Once a non-empty config is saved, treat
  // that row as a one-item manual rule; an untouched `{}` row stays pending.
  if (!Object.keys(config).length) return null;
  return { ...config, id: null, name: "手动配置队列项", enabled: true, condition_mode: "all", batch_size: 1 };
}

function inputForItem(item: WorkerRecord, task: WorkerRecord | null, sessionKey: string) {
  const config = item.config && typeof item.config === "object" ? item.config : {};
  // `config` is a snapshot captured when the queue row was created.  It must
  // win over the current rule so editing a rule later cannot rewrite work
  // that is already pending.  The task still supplies trigger metadata and
  // backwards-compatible defaults for legacy rows with an empty snapshot.
  const proxyMode = config.proxy_mode ?? task?.proxy_mode ?? "direct";
  const manualProxyId = config.manual_proxy_id ?? task?.manual_proxy_id ?? null;
  const assignedProxyId = item.bound_proxy_id ?? config.assigned_proxy_id ?? null;
  const proxySource = proxyMode === "auto"
    ? (assignedProxyId ? { mode: "existing", existing_ids: [assignedProxyId] } : { mode: "auto" })
    : proxyMode === "manual" && manualProxyId
      ? { mode: "existing", existing_ids: [manualProxyId] }
      : null;
  return {
    ...config,
    session_keys: [sessionKey],
    name_prefix: config.name_prefix || task?.name_prefix || "claude-",
    group_ids: Array.isArray(config.group_ids) ? config.group_ids : (Array.isArray(task?.group_ids) ? task.group_ids : []),
    account_policy: config.account_policy ?? task?.account_policy,
    account_options: config.account_options ?? task?.account_options,
    // importClaudeOAuthToken consumes the normalized names `policy` and
    // `options`; keep the rule DTO's UI names above while passing both forms
    // so limits and request-compatibility settings are actually persisted.
    policy: config.policy ?? config.account_policy ?? task?.account_policy,
    options: config.options ?? config.account_options ?? task?.account_options,
    cc_template_id: Object.hasOwn(config, "cc_template_id") ? config.cc_template_id : task?.cc_template_id ?? null,
    test_proxies_before_run: config.test_proxies_before_run ?? task?.test_proxies_before_run ?? false,
    proxy_source: config.proxy_source ?? proxySource ?? undefined,
    outbound_proxy_mode: proxyMode,
    outbound_proxy_id: proxyMode === "auto" ? assignedProxyId : proxyMode === "manual" ? manualProxyId : undefined,
  };
}

async function appendEvent(store: WorkerStore, event: WorkerRecord) {
  try {
    await store.insert("onboardingEvents", withTimestamps({ metadata: {}, ...event, id: makeId("onb_evt_") }, { create: true }));
  } catch { /* event logging must never stop queue processing */ }
}

async function appendQueueEvent(store: WorkerStore, item: WorkerRecord, runId: unknown, status: string, { task = null, accountId = null, error = null }: { task?: WorkerRecord | null; accountId?: unknown; error?: unknown } = {}) {
  const [resolvedTask, proxies] = await Promise.all([
    task ? Promise.resolve(task) : (item.task_id ? store.get("onboardingTasks", item.task_id) : Promise.resolve(null)),
    store.collection("outboundProxies").catch(() => []),
  ]);
  const proxy = proxies.find((row) => row.id === (item.bound_proxy_id ?? item.config?.assigned_proxy_id));
  const success = status === "imported" || status === "duplicate";
  await appendEvent(store, {
    queue_id: item.id,
    run_id: runId,
    task_id: item.task_id ?? null,
    task_name: resolvedTask?.name ?? item.task_name ?? null,
    event_type: status,
    type: status,
    outcome: success ? "success" : "failed",
    status,
    message: error || (status === "imported" ? "账号导入成功" : status === "duplicate" ? "账号已存在，未重复导入" : "上号失败"),
    error,
    account_id: accountId,
    session_key_hint: item.session_key_hint ?? null,
    proxy_display: item.bound_proxy_display ?? proxy?.name ?? proxy?.url ?? null,
    metadata: {},
  });
}

async function markItemFailed(store: WorkerStore, item: WorkerRecord, runId: unknown, error: unknown, task: WorkerRecord | null = null, failureStatus = "failed") {
  const message = String(failure(error)?.message || error || "导入失败").slice(0, 2000);
  let finalized: WorkerRecord | null = null;
  try { finalized = await finalizeQueueItem(store, item, { status: failureStatus, last_error: message, completed_at: now() }); } catch {}
  const effectiveStatus = ["imported", "duplicate"].includes(finalized?.status as string) ? finalized!.status! : failureStatus;
  await appendQueueEvent(store, item, runId, effectiveStatus, {
    task,
    accountId: finalized?.account_id ?? null,
    error: ["imported", "duplicate"].includes(effectiveStatus) ? null : message,
  });
  return { ok: ["imported", "duplicate"].includes(effectiveStatus), status: effectiveStatus, error: ["imported", "duplicate"].includes(effectiveStatus) ? undefined : message, account_id: finalized?.account_id ?? null, queue_id: item.id };
}

async function updateQueue(store: WorkerStore, id: unknown, updater: (row: WorkerRecord) => WorkerRecord) {
  return store.update("onboardingQueue", id, (row) => ({ ...row, ...updater(row), updated_at: now() }));
}

// Queue state is bookkeeping around the upstream import.  A transient store
// failure must not turn a successful upstream import into a failed result (the
// outer queue loop would otherwise retry the credential and create a confusing
// duplicate).  Retry once, then keep the authoritative row if another worker
// already finalized it.  The next stale-lease pass can safely reconcile a row
// that remains `running`.
async function finalizeQueueItem(store: WorkerStore, item: WorkerRecord, patch: WorkerRecord) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await updateQueue(store, item.id, (row) => {
        // Never downgrade a terminal result written by a racing recovery pass.
        if (["imported", "duplicate"].includes(row.status as string) && !["imported", "duplicate"].includes(patch.status as string)) return {};
        return patch;
      });
    } catch (cause) {
      lastError = cause;
    }
  }
  const current = await store.get("onboardingQueue", item.id).catch(() => null);
  if (current) return current;
  if (lastError) throw lastError;
  return item;
}

async function claimItem(store: WorkerStore, id: unknown, staleAfterMs = STALE_ITEM_MS) {
  return store.transact((state) => {
    const row = state.onboardingQueue.find((item) => item.id === id);
    if (!row) return null;
    const updatedAt = Date.parse(row.updated_at || "");
    const stale = row.status === "running" && (!Number.isFinite(updatedAt) || updatedAt < Date.now() - staleAfterMs);
    if (row.status !== "pending" && !stale) return null;
    row.status = "running";
    row.attempt_count = Number(row.attempt_count || 0) + 1;
    row.started_at = now();
    row.last_error = null;
    row.updated_at = now();
    return structuredClone(row);
  });
}

async function resolveWorkerUser(store: WorkerStore, item: WorkerRecord, task: WorkerRecord | null, explicitUser: WorkerRecord | null) {
  if (explicitUser) return explicitUser;
  const ownerId = item?.created_by_user_id ?? task?.created_by_user_id ?? null;
  if (ownerId) {
    const owner = await store.get("users", ownerId);
    if (owner && (owner.role === "admin" || (owner.role === "vendor" && owner.vendor_role === "admin"))) return owner;
    return null;
  }
  // Legacy queue rows predate created_by_user_id. They are admin-owned by
  // convention; this identity is only used for authorization checks and is
  // never persisted with credentials.
  return { id: "onboarding-worker", role: "admin", vendor_role: "admin" };
}

function resultStatus(result: WorkerRecord | null | undefined) {
  if (result?.ok || result?.status === "imported" || result?.status === "success") return "imported";
  if (result?.duplicate || result?.status === "duplicate" || result?.code === "account_already_exists") return "duplicate";
  if (["invalid_session_key", "account_session_invalid", "session_authorization_failed", "session_key_required"].includes(result?.code as string)) return "sk_invalid";
  if (["proxy_unavailable", "proxy_failed", "proxy_capacity_exceeded"].includes(result?.code as string)) return "proxy_failed";
  return "failed";
}

async function updateRun(store: WorkerStore, id: unknown, patch: WorkerRecord) {
  if (!id) return null;
  try { return await store.update("onboardingRuns", id, (row) => ({ ...row, ...patch, updated_at: now() })); } catch { return null; }
}

export async function processOnboardingItem({ store: repository, item, task = null, user = null, runId = null, processItem = null, log = () => {} }: WorkerItemOptions = {}): Promise<WorkerItemResult> {
  const store = repository as WorkerStore | undefined;
  if (!store || !item?.id) throw new TypeError("store and queue item are required");
  const resolvedTask = task ?? (item.task_id ? await store.get("onboardingTasks", item.task_id) : null);
  // Fast recovery path for a worker/process crash after account commit. The
  // transactional marker in oauth-token-import remains the race-safe source
  // of truth when two workers observe the same stale lease concurrently.
  const priorImport = (await store.collection("oauthAccounts")).find((account) => account.onboarding_queue_id === item.id);
  if (priorImport) {
    await finalizeQueueItem(store, item, { status: "imported", account_id: priorImport.id, last_error: null, completed_at: now(), result: { status: "imported", account_id: priorImport.id } });
    await appendQueueEvent(store, item, runId, "imported", { task: resolvedTask, accountId: priorImport.id });
    return { ok: true, status: "imported", account_id: priorImport.id, queue_id: item.id, recovered: true };
  }
  const sessionKey = openSecret(item.session_key_enc);
  if (!sessionKey) {
    const error = "队列项缺少可用的加密 Session Key";
    return markItemFailed(store, item, runId, error, resolvedTask);
  }
  const resolvedUser = await resolveWorkerUser(store, item, resolvedTask, user);
  if (!resolvedUser) {
    const error = "创建队列项的管理员账号不存在或无权执行自动上号";
    return markItemFailed(store, item, runId, error, resolvedTask);
  }
  const input = inputForItem(item, resolvedTask, sessionKey);
  if (input.test_proxies_before_run && input.outbound_proxy_mode !== "direct") {
    try {
      const binding = await resolveAccountProxy(store, input);
      const proxy = binding.outbound_proxy_id ? await store.get("outboundProxies", binding.outbound_proxy_id) : null;
      const probe = proxy ? await probeProxy(proxy) : { ok: false, error: "没有可用代理" };
      if (!probe.ok) return markItemFailed(store, item, runId, probe.error || "代理测试失败", resolvedTask, "proxy_failed");
    } catch (cause) {
      return markItemFailed(store, item, runId, cause, resolvedTask, "proxy_failed");
    }
  }
  let batch: WorkerRecord | null;
  try {
    batch = processItem ? await processItem({ store, item, task: resolvedTask, input, user: resolvedUser }) : await importClaudeBatch({ store: repository!, user: resolvedUser, input, kind: "session_key", onboardingQueueId: item.id });
  } catch (cause) {
    batch = { results: [{ ok: false, status: "failed", error: failure(cause)?.message || "导入失败", code: failure(cause)?.code || "import_failed" }] };
  }
  const result = Array.isArray(batch?.results) ? batch.results[0] : batch;
  const status = resultStatus(result);
  const next = await finalizeQueueItem(store, item, {
    status,
    account_id: result?.account_id ?? result?.account?.id ?? null,
    last_error: status === "imported" || status === "duplicate" ? null : result?.error || "导入失败",
    completed_at: now(),
    result: result ? { status: result.status, code: result.code, account_id: result.account_id ?? result.account?.id ?? null } : null,
  });
  // If the atomic importer already committed the queue row, preserve that
  // terminal status even when a post-import metadata update failed.
  const effectiveStatus = ["imported", "duplicate"].includes(next?.status as string) ? next!.status! : status;
  await appendQueueEvent(store, item, runId, effectiveStatus, { task: resolvedTask, accountId: next?.account_id ?? null, error: next?.last_error ?? null });
  try { log({ event: "onboarding_item_processed", queue_id: item.id, status: effectiveStatus }); } catch {}
  return { ...(result || {}), status: effectiveStatus, queue_id: item.id };
}

async function createRun(store: WorkerStore, task: WorkerRecord, items: WorkerRecord[]) {
  const run = withTimestamps({
    id: makeId("onb_run_"), task_id: task?.id ?? null, task_name: task?.name ?? null,
    status: "running", started_at: now(), finished_at: null, requested_count: items.length,
    progress_total: items.length, progress_done: 0, succeeded_count: 0, failed_count: 0,
    last_error: null, item_ids: items.map((item) => item.id), results: [],
  }, { create: true });
  await store.insert("onboardingRuns", run);
  return run;
}

export async function processOnboardingQueue({ store: repository, user = null, limit = 500, concurrency = 1, claimTimeoutMs = STALE_ITEM_MS, processItem = null, log = () => {}, shouldStop = () => false }: WorkerQueueOptions = {}): Promise<WorkerQueueResult> {
  const store = repository as WorkerStore | undefined;
  if (!store) throw new TypeError("store is required");
  const maxConcurrency = asInt(concurrency, DEFAULT_CONCURRENCY, 1, MAX_CONCURRENCY);
  const [queue, tasks] = await Promise.all([store.collection("onboardingQueue"), store.collection("onboardingTasks")]);
  const enabledTasks = tasks.filter(taskEnabled);
  const taskById = new Map(enabledTasks.map((task) => [task.id, task]));
  const nowMs = Date.now();
  const grouped = new Map<unknown, WorkerRecord[]>();
  for (const row of queue) {
    const updatedAt = Date.parse(row.updated_at || "");
    // Use the same lease timeout as claimItem.  Keeping this value configurable
    // is important for tests and for deployments that deliberately shorten the
    // recovery window; otherwise a row could be selected here but then fail
    // the claim below because the two stale predicates disagree.
    const staleRunning = row.status === "running" && (!Number.isFinite(updatedAt) || updatedAt < nowMs - claimTimeoutMs);
    if ((row.status !== "pending" && !staleRunning)) continue;
    const task = row.task_id ? taskById.get(row.task_id) : manualTaskFor(row);
    if (!task || !taskDue(task, nowMs)) continue;
    const groupKey = row.task_id ?? `manual:${row.id}`;
    const list = grouped.get(groupKey) ?? [];
    list.push(row);
    grouped.set(groupKey, list);
  }
  const batches = [];
  for (const [taskId, rows] of grouped) {
    const task = rows[0]!.task_id ? taskById.get(rows[0]!.task_id) : manualTaskFor(rows[0]!);
    if (!(await conditionSatisfied(store, task!, rows.length))) continue;
    const selected = rows.sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || ""))).slice(0, taskBatchSize(task!));
    if (!selected.length) continue;
    batches.push({ task: task!, rows: selected });
  }
  const results: WorkerItemResult[] = [];
  let remaining = asInt(limit, 500, 1, 5000);
  for (const batch of batches) {
    if (remaining <= 0 || shouldStop()) break;
    batch.rows = batch.rows.slice(0, remaining);
    remaining -= batch.rows.length;
    const run = await createRun(store, batch.task, batch.rows);
    let cursor = 0;
    const batchResults: WorkerItemResult[] = [];
    const runOne = async () => {
      for (;;) {
        // Shutdown is cooperative: finish the claimed in-flight item, but do
        // not lease another queue item once stop() has been requested.
        if (shouldStop()) return;
        const index = cursor++;
        if (index >= batch.rows.length) return;
        const claimed = await claimItem(store, batch.rows[index]!.id, claimTimeoutMs);
        if (!claimed) continue;
        let result: WorkerItemResult;
        try {
          result = await processOnboardingItem({ store: repository, item: claimed, task: batch.task, user, runId: run.id, processItem, log });
        } catch (cause) {
          result = await markItemFailed(store, claimed, run.id, cause, batch.task);
        }
        results.push(result);
        batchResults.push(result);
        // Update counters from the row currently held by the store transaction;
        // workers may complete concurrently and a read-then-write pair would
        // otherwise lose one completion.
        try {
          await store.update("onboardingRuns", run.id, (done) => ({
            ...done,
            progress_done: Number(done.progress_done || 0) + 1,
            succeeded_count: Number(done.succeeded_count || 0) + (result.status === "imported" || result.status === "duplicate" ? 1 : 0),
            failed_count: Number(done.failed_count || 0) + (result.status === "imported" || result.status === "duplicate" ? 0 : 1),
            last_error: result.status === "failed" || result.status === "sk_invalid" || result.status === "proxy_failed" ? result.error ?? null : done.last_error ?? null,
            results: [...(Array.isArray(done.results) ? done.results : []), { queue_id: result.queue_id, status: result.status, account_id: result.account_id ?? result.account?.id ?? null }],
            updated_at: now(),
          }));
        } catch { /* queue item state remains authoritative if run logging fails */ }
      }
    };
    await Promise.all(Array.from({ length: Math.min(maxConcurrency, batch.rows.length) }, runOne));
    // Only advance the rule interval after at least one item was actually
    // claimed. A concurrent worker may win the claim race, so an empty run
    // must not suppress the next eligible tick.
    if (batch.rows.some((row) => results.some((result) => result.queue_id === row.id))) {
      try { await store.update("onboardingTasks", batch.task.id, (row) => ({ ...row, last_run_at: now(), updated_at: now() })); } catch {}
    }
    const finished = await store.get("onboardingRuns", run.id);
    // The console DTO only renders `succeeded` and `failed` for completed
    // runs. A cooperative shutdown that leaves part of a batch unclaimed is
    // therefore reported as failed (with progress counters showing the
    // partial drain) rather than an unsupported `cancelled` value.
    const runStatus = batchResults.length < batch.rows.length || ((finished?.failed_count || 0) as number) > 0
      ? "failed"
      : "succeeded";
    await updateRun(store, run.id, { status: runStatus, finished_at: now() });
  }
  return { ok: true, processed: results.length, imported: results.filter((r) => r.status === "imported").length, duplicate: results.filter((r) => r.status === "duplicate").length, failed: results.filter((r) => !["imported", "duplicate"].includes(r.status)).length, results };
}

export function startOnboardingWorker({ store, env = process.env, user = null, intervalMs = env.ONBOARDING_WORKER_INTERVAL_MS, concurrency = env.ONBOARDING_WORKER_CONCURRENCY, firstDelayMs = env.ONBOARDING_WORKER_FIRST_DELAY_MS, log = () => {}, processItem = null }: WorkerOptions = {}) {
  const enabled = !envFalse(env.ONBOARDING_WORKER_ENABLED ?? "true");
  const period = asInt(intervalMs, DEFAULT_INTERVAL_MS, 250, 86_400_000);
  const maxConcurrency = asInt(concurrency, DEFAULT_CONCURRENCY, 1, MAX_CONCURRENCY);
  let timer: NodeJS.Timeout | null = null;
  let pending: Promise<WorkerQueueResult | { ok: false; error: string }> | null = null;
  let stopped = false;
  WORKER_STATE.enabled = enabled;
  WORKER_STATE.running = enabled;
  WORKER_STATE.started_at = enabled ? now() : null;
  WORKER_STATE.last_error = null;
  try { log({ event: "onboarding_worker_started", enabled, interval_ms: period, concurrency: maxConcurrency }); } catch {}
  const tick = async () => {
    if (stopped || !enabled || pending) return pending || { skipped: true };
    pending = processOnboardingQueue({ store, concurrency: maxConcurrency, user, processItem, log, shouldStop: () => stopped })
      .then((result) => { WORKER_STATE.processed += result.processed; WORKER_STATE.succeeded += result.imported; WORKER_STATE.failed += result.failed; WORKER_STATE.last_tick_at = now(); return result; })
      .catch((cause) => { WORKER_STATE.last_error = failure(cause)?.message || "worker_failed"; try { log({ event: "onboarding_worker_failed", error: "worker_failed" }); } catch {} return { ok: false as const, error: "worker_failed" }; })
      .finally(() => { pending = null; });
    return pending;
  };
  const schedule = (delay: number) => {
    if (stopped || !enabled) return;
    timer = setTimeout(async () => { timer = null; await tick(); schedule(period); }, delay);
    timer.unref?.();
  };
  schedule(asInt(firstDelayMs, 1000, 0, 86_400_000));
  return { enabled, intervalMs: period, concurrency: maxConcurrency, tick, status: onboardingWorkerStatus, async stop() { stopped = true; WORKER_STATE.running = false; if (timer) clearTimeout(timer); timer = null; if (pending) await pending; } };
}
