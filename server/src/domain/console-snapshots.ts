import { createHash, randomUUID } from 'node:crypto';
import { authorizeAdminRoute } from '../services/console-authorization.js';
import type { HttpUser } from '../routes/http-contracts.js';

export interface ConsoleRevision { namespace: string; configuration: string; history: string }
export interface ConsoleEntry { path: string; value: unknown; captured_at: number }
interface Entry extends ConsoleEntry { generation: number; history: string }
interface Scope { actor: HttpUser; touched: number; entries: Map<string, Entry>; warming: Promise<void> | null; seeded: boolean }
interface Options {
  readVersion(): Promise<ConsoleRevision>;
  user(id: string): Promise<HttpUser | null>;
  load(path: string, actor: HttpUser, signal?: AbortSignal): Promise<{ status: number; value: unknown }>;
  clock?: () => number;
}
const personal = ['/me/dashboard?window=24h', '/me/dashboard?window=7d', '/me/dashboard?window=30d',
  '/me/usage?range=24h', '/me/usage?granularity=hour&preset=today', '/me/logs?limit=50', '/me/logs?limit=50&preset=today', '/clients', '/clients?include_deleted=1',
  '/clients?page_mode=1&page=1&limit=100', '/groups', '/plans', '/subscription', '/subscription/pending', '/me/billing'];
const operator = ['/admin/oauth-accounts/today-summary', '/admin/oauth-accounts/pool-summary',
  '/admin/oauth-accounts/effective-capacity', '/admin/archived-accounts?page=1&page_size=20&query=&owner=&created_from=&created_to=', '/admin/archived-accounts/owners',
  '/admin/outbound-proxies?page=1&limit=50',
  '/admin/groups', '/admin/vendors', '/admin/vendors?include_usage=true', '/admin/account-policy-templates',
  '/admin/cc-disguise-templates', '/admin/cc-disguise-templates/system/default'];
const administrator = ['/admin/overview?slice=time&granularity=day', '/admin/overview?slice=time&granularity=hour',
  '/admin/users?expand=clients&page=1&limit=50', '/admin/tls-profiles', '/admin/plans', '/admin/plans/subscriptions',
  '/admin/invoices/model-pricing', '/admin/invoices/billing-evaluation-failures', '/admin/campaigns',
  '/admin/metrics?window=1h', '/admin/metrics?window=24h', '/admin/metrics?window=7d',
  '/admin/usage/keys?range=today&page=1&limit=50&sort=cost&direction=desc', '/admin/audit?limit=50&offset=0',
  '/admin/moderation-logs?limit=50', '/admin/alerts/rules', '/admin/alerts/channels', '/admin/alerts/summary',
  '/admin/request-logs?mode=cursor&limit=50&range=24h', '/admin/account-lifecycle?range=7d', '/admin/account-lifecycle?range=30d',
  '/admin/alerts/deliveries?limit=100', '/admin/system/info', '/admin/system/components', '/admin/system/gateway',
  '/admin/system/gateway/workers', '/admin/host-metrics?intervalMs=3000', '/admin/network-quality',
  '/admin/system-monitor/cache?hours=3', '/admin/system-monitor/cache?hours=24', '/admin/system-monitor/network?windowMinutes=60',
  '/admin/sk-onboarding/tasks', '/admin/sk-onboarding/runs?limit=200', '/admin/sk-onboarding/queue-events?limit=200',
  '/admin/sk-onboarding/queue?status=pending,running,imported,failed,duplicate,proxy_failed,quota_blocked,sk_invalid,reauth_required,paused&page=1&page_size=100'];
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function consolePrincipal(actor: HttpUser): string {
  return digest([actor.id, actor.role, actor.vendor_role, actor.status, actor.deleted_at, actor.parent_vendor_id, actor.agent_id,
    actor.permissions, actor.can_view_pool_accounts, actor.effective_account_policy_access, actor.account_policy_access,
    actor.can_view_account_policy, actor.can_edit_account_policy, actor.can_delegate_account_policy,
    actor.group_ids, actor.cc_template_ids, actor.policy_template_ids, actor.account_policy_delegate, actor.invited_by]);
}
const accountDetailPath = /^\/admin\/oauth-accounts\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\?include_failure_history=0$/i;
export function consolePath(path: string): string {
  const url = new URL(path, 'http://console.local');
  url.searchParams.sort();
  return url.pathname + (url.search ? url.search : '');
}
export function consoleDefaultPaths(actor: HttpUser): string[] {
  const visiblePersonal = actor.role === 'vendor' ? personal.filter(path => path.startsWith('/me/usage') || path.startsWith('/me/logs')
    || path === '/me/dashboard?window=24h' || path === '/clients?include_deleted=1' || path === '/groups') : personal;
  return [...visiblePersonal, ...operator, ...(actor.role === 'admin' ? administrator : [])].filter(path =>
    !path.startsWith('/admin/') || authorizeAdminRoute(actor, new URL(path, 'http://console.local').pathname, 'GET') === true).map(consolePath);
}
const allowed = new Set([...personal, ...operator, ...administrator].map(consolePath));
function timing(path: string): { refresh: number; expires: number; timeDriven: boolean } {
  const pathname = new URL(path, 'http://console.local').pathname;
  if (/\/(?:host-metrics|network-quality|system\/components|system\/info|alerts(?:\/|$)|sk-onboarding(?:\/|$))/.test(pathname)) {
    return { refresh: 5000, expires: 15_000, timeDriven: true };
  }
  if (/\/(?:dashboard|usage|logs|overview|metrics|audit|request-logs|moderation-logs|account-lifecycle|vendor-usage)(?:\/|$)/.test(pathname)
    || pathname.startsWith('/admin/oauth-accounts/') || path.includes('include_usage=true') || pathname.startsWith('/admin/system-monitor/')) {
    return { refresh: 10_000, expires: 90_000, timeDriven: false };
  }
  return { refresh: 15_000, expires: 60_000, timeDriven: false };
}
const forbiddenField = /^(?:password(?:[_-]?(?:hash|salt))?|totp[_-]?secret(?:_enc)?|(?:access|refresh|session|api|oauth)[_-]?(?:token|key)(?:_enc|_hash)?|token(?:_hash|_salt)?|secret|credentials?|code_verifier|authorization|channel_config_enc|signed_license)$/i;
function containsSecret(value: unknown, depth = 0): boolean {
  if (depth > 30) return true;
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, child]) => forbiddenField.test(key) && child != null && child !== '' || containsSecret(child, depth + 1));
}

export class ConsoleSnapshots {
  private readonly clock: () => number;
  private readonly scopes = new Map<string, Scope>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private revision: ConsoleRevision | null = null;
  private versionTask: Promise<ConsoleRevision> | null = null;
  private versionAt = 0;
  private epoch = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private cycle: Promise<void> | null = null;
  private stopped = false;
  private listeners = new Set<() => void>();
  private readonly boot = randomUUID();
  private controller = new AbortController();
  private slots = 0;
  private waiters: Array<{ priority: number; resolve: () => void }> = [];

  constructor(private readonly options: Options) { this.clock = options.clock ?? Date.now; }
  private async limited<T>(operation: () => Promise<T>, priority = 0): Promise<T> {
    if (this.slots >= 2) await new Promise<void>(resolve => this.waiters.push({ priority, resolve }));
    else this.slots++;
    try { return await operation(); }
    finally {
      const high = this.waiters.findIndex(waiter => waiter.priority > 0);
      const next = high >= 0 ? this.waiters.splice(high, 1)[0] : this.waiters.shift();
      if (next) next.resolve(); else this.slots--;
    }
  }
  private changed(): void { for (const listener of this.listeners) { try { listener(); } catch {} } }
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  status() {
    return { version: digest([this.boot, this.epoch, this.revision, Math.floor(this.clock() / 10_000)]), capturedAt: this.clock() };
  }
  invalidate(): void {
    this.epoch++; this.versionAt = 0;
    for (const scope of this.scopes.values()) { scope.entries.clear(); scope.warming = null; }
    this.changed();
  }
  begin(): number { return this.epoch; }
  private async abortable<T>(operation: Promise<T>): Promise<T> {
    const signal = this.controller.signal;
    if (signal.aborted) throw new Error('Console snapshots stopped');
    return new Promise<T>((resolve, reject) => {
      const abort = () => reject(new Error('Console snapshots stopped'));
      signal.addEventListener('abort', abort, { once: true });
      operation.then(resolve, reject).finally(() => { signal.removeEventListener('abort', abort); });
    });
  }
  private async version(force = false): Promise<ConsoleRevision> {
    if (!force && this.revision && this.clock() - this.versionAt < 250) return this.revision;
    if (force && this.versionTask) await this.versionTask;
    if (!this.versionTask) {
      this.versionTask = this.abortable(this.options.readVersion()).then(version => {
        if (this.stopped) throw new Error('Console snapshots stopped');
        if (this.revision && (this.revision.namespace !== version.namespace || this.revision.configuration !== version.configuration)) this.invalidate();
        this.revision = version; this.versionAt = this.clock();
        return version;
      }).finally(() => { this.versionTask = null; });
    }
    return this.versionTask;
  }
  private scope(actor: HttpUser): Scope {
    const key = consolePrincipal(actor);
    for (const [id, candidate] of this.scopes) if (candidate.actor.id === actor.id && id !== key) this.scopes.delete(id);
    let scope = this.scopes.get(key);
    if (!scope) {
      if (this.scopes.size >= 32) {
        const oldest = [...this.scopes].sort((left, right) => left[1].touched - right[1].touched)[0];
        if (oldest) this.scopes.delete(oldest[0]);
      }
      scope = { actor, touched: this.clock(), entries: new Map(), warming: null, seeded: false }; this.scopes.set(key, scope);
    }
    scope.actor = actor; scope.touched = this.clock();
    return scope;
  }
  private permitted(path: string, actor: HttpUser): boolean {
    return actor.status === 'active' && !actor.deleted_at && (allowed.has(path) || accountDetailPath.test(path))
      && (!path.startsWith('/admin/') || authorizeAdminRoute(actor, new URL(path, 'http://console.local').pathname, 'GET') === true);
  }
  private async produce(path: string, scope: Scope, preverified = false, priority = 0): Promise<unknown> {
    const key = this.epoch + ':' + consolePrincipal(scope.actor) + ':' + path;
    const existing = this.inflight.get(key); if (existing) return existing;
    const task = this.limited(async () => {
      if (this.stopped) return null;
      const before = await this.version(); const epoch = this.epoch;
      const actor = preverified ? scope.actor : await this.abortable(this.options.user(String(scope.actor.id)));
      if (!actor || (!preverified && consolePrincipal(actor) !== consolePrincipal(scope.actor)) || !this.permitted(path, actor)) return null;
      const capturedAt = this.clock();
      const result = await this.abortable(this.options.load(path, actor, this.controller.signal));
      if (this.stopped || epoch !== this.epoch || result.status !== 200 || containsSecret(result.value)) return null;
      const after = preverified ? before : await this.version(true);
      if (before.namespace !== after.namespace || before.configuration !== after.configuration || epoch !== this.epoch) return null;
      if (!preverified) {
        const current = await this.abortable(this.options.user(String(actor.id)));
        if (!current || consolePrincipal(current) !== consolePrincipal(actor)) return null;
      }
      if (Buffer.byteLength(JSON.stringify(result.value) ?? '') > 512 * 1024) return null;
      const entry: Entry = { path, value: structuredClone(result.value), captured_at: capturedAt, generation: epoch, history: before.history };
      scope.entries.set(path, entry);
      this.bound(scope);
      return entry;
    }, priority).catch(() => null).finally(() => { if (this.inflight.get(key) === task) this.inflight.delete(key); });
    this.inflight.set(key, task); return task;
  }
  async read(path: string, actor: HttpUser): Promise<ConsoleEntry | null> {
    path = consolePath(path);
    if (!this.permitted(path, actor) || this.stopped) return null;
    await this.version();
    const scope = this.scope(actor);
    let saved = scope.entries.get(path);
    if (!saved) {
      const pending = this.inflight.get(this.epoch + ':' + consolePrincipal(actor) + ':' + path);
      if (pending) {
        await Promise.race([pending, new Promise(resolve => setTimeout(resolve, 300))]);
        saved = scope.entries.get(path);
      }
    }
    const policy = timing(path);
    if (!saved || saved.generation !== this.epoch || saved.captured_at > this.clock() || this.clock() - saved.captured_at >= 15 * 60_000) return null;
    const age = this.clock() - saved.captured_at;
    if (age >= policy.refresh) void this.produce(path, scope, false, 1);
    return structuredClone(saved);
  }
  capture(path: string, actor: HttpUser, value: unknown, guard: number): void {
    path = consolePath(path);
    if (this.stopped || guard !== this.epoch || !this.permitted(path, actor) || containsSecret(value)) return;
    if (Buffer.byteLength(JSON.stringify(value) ?? '') > 512 * 1024) return;
    const scope = this.scope(actor);
    scope.entries.set(path, { path, value: structuredClone(value), captured_at: this.clock(), generation: this.epoch, history: this.revision?.history ?? '' });
    this.bound(scope);
  }
  private bound(scope: Scope): void {
    let size = 0;
    for (const [key, entry] of [...scope.entries].reverse()) {
      size += Buffer.byteLength(JSON.stringify(entry));
      if (size > 2 * 1024 * 1024) scope.entries.delete(key);
    }
  }
  private warm(scope: Scope): Promise<void> {
    if (scope.warming) return scope.warming;
    const epoch = this.epoch;
    const task = (async () => {
      for (const path of consoleDefaultPaths(scope.actor)) {
        if (this.stopped || epoch !== this.epoch) return;
        const saved = scope.entries.get(path);
        const policy = timing(path), age = saved ? this.clock() - saved.captured_at : Infinity;
        if (saved && saved.generation === this.epoch && age >= 0 && (age < policy.refresh
          || !policy.timeDriven && saved.history === this.revision?.history && age < Math.min(60_000, policy.expires - 5000))) continue;
        await this.produce(path, scope);
        await new Promise<void>(resolve => setImmediate(resolve));
      }
    })().finally(() => { if (scope.warming === task) scope.warming = null; });
    scope.warming = task; return task;
  }
  prefetch(paths: readonly string[], actor: HttpUser): void {
    if (this.stopped || !paths.length) return;
    const scope = this.scope(actor);
    void (async () => {
      const current = await this.options.user(String(actor.id)).catch(() => null);
      if (!current || consolePrincipal(current) !== consolePrincipal(actor) || this.stopped) return;
      for (const path of paths.slice(0, 50)) {
        const canonical = consolePath(path);
        if (!this.permitted(canonical, actor)) continue;
        const saved = scope.entries.get(canonical);
        const threshold = accountDetailPath.test(canonical) ? 5 * 60_000 : timing(canonical).refresh;
        if (saved && saved.generation === this.epoch && this.clock() - saved.captured_at < threshold) continue;
        void this.produce(canonical, scope, true, 1);
      }
    })();
  }
  async bootstrap(actor: HttpUser) {
    await this.version();
    const scope = this.scope(actor);
    if (!scope.seeded) { scope.seeded = true; void this.warm(scope); }
    return { principal_id: String(actor.id), version: this.status().version,
      entries: [...scope.entries.values()].filter(entry => allowed.has(entry.path) && this.permitted(entry.path, actor)
        && entry.generation === this.epoch && entry.captured_at <= this.clock() && this.clock() - entry.captured_at < 15 * 60_000)
        .map(entry => structuredClone({ path: entry.path, value: entry.value, captured_at: entry.captured_at })) };
  }
  start(): void {
    if (this.timer || this.cycle) return;
    this.stopped = false;
    if (this.controller.signal.aborted) this.controller = new AbortController();
    const run = () => {
      this.timer = null;
      this.cycle = this.tick().finally(() => {
        this.cycle = null;
        if (!this.stopped) { this.timer = setTimeout(run, 5000); this.timer.unref(); }
      });
    };
    run();
  }
  async tick(): Promise<void> {
    try {
      await this.version();
      const now = this.clock();
      for (const [key, scope] of this.scopes) if (now - scope.touched >= 15 * 60_000) this.scopes.delete(key);
      this.changed();
    } catch { /* Live authorized routes remain the cold/error fallback. */ }
  }
  async stop(): Promise<void> {
    this.stopped = true;
    this.controller.abort();
    for (const waiter of this.waiters.splice(0)) waiter.resolve();
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.listeners.clear();
    await this.cycle;
    await Promise.allSettled([...this.inflight.values()]);
    this.scopes.clear();
  }
}
