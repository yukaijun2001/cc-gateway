import { createHash } from 'node:crypto';
import type { AccountReportCache } from './account-report-cache.js';

export interface ConsoleReadModelIdentity { namespace: string; revision: string }
export interface ConsoleReadModelSource {
  readVersion(signal?: AbortSignal): Promise<ConsoleReadModelIdentity>;
  load(now: number, signal?: AbortSignal): Promise<ConsoleReadModelIdentity & { capturedAt?: number; body: unknown }>;
}
export interface ConsoleReadModelStatus {
  version: string | null; capturedAt: number | null; running: boolean; refreshing: boolean; lastError?: string;
}
export interface ConsoleReadModelResult { body: unknown; revision: string; capturedAt: number; stale: boolean; refreshing: boolean }

interface Snapshot extends ConsoleReadModelIdentity {
  version: 1; name: string; report: { capturedAt: number }; body: unknown;
}
interface Options {
  cache?: AccountReportCache | null; clock?: () => number;
  pollIntervalMs?: number; refreshIntervalMs?: number; maxAgeMs?: number;
}
const MAX_BYTES = 1024 * 1024;
const CACHE_TIMEOUT_MS = 100;
const CACHE_FAILURE_BACKOFF_MS = 5000;
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const interval = (value: number | undefined, fallback: number) => Number.isFinite(value) && value! > 0 ? value! : fallback;
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sameIdentity = (left: ConsoleReadModelIdentity | null, right: ConsoleReadModelIdentity) => left?.namespace === right.namespace && left.revision === right.revision;
const validIdentity = (identity: ConsoleReadModelIdentity): boolean => typeof identity?.namespace === 'string' && !!identity.namespace.trim()
  && typeof identity.revision === 'string' && !!identity.revision.trim();

function abortable<T>(operation: () => Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error('Console read-model stopped'));
  return new Promise<T>((resolve, reject) => {
    const abort = () => { signal.removeEventListener('abort', abort); reject(new Error('Console read-model stopped')); };
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(operation).then(value => {
      signal.removeEventListener('abort', abort);
      resolve(value);
    }, error => {
      signal.removeEventListener('abort', abort);
      reject(error);
    });
  });
}

export class ConsoleReadModels {
  private readonly clock: () => number;
  private readonly pollIntervalMs: number;
  private readonly refreshIntervalMs: number;
  private readonly maxAgeMs: number;
  private readonly cache: AccountReportCache | null;
  private current: Snapshot | null = null;
  private identity: ConsoleReadModelIdentity | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private task: Promise<void> | null = null;
  private controller: AbortController | null = null;
  private cacheUnavailableUntil = 0;
  private lastError?: string;
  private epoch = 0;
  private readSequence = 0;
  private observedSequence = 0;
  private stopped = false;
  private listeners = new Set<(status: ConsoleReadModelStatus) => void>();

  constructor(private readonly name: string, private readonly source: ConsoleReadModelSource, options: Options = {}) {
    if (!name.trim()) throw new TypeError('Console read-model name is required');
    this.clock = options.clock ?? Date.now;
    this.pollIntervalMs = interval(options.pollIntervalMs, 2000);
    this.refreshIntervalMs = interval(options.refreshIntervalMs, 5000);
    this.maxAgeMs = interval(options.maxAgeMs, 5 * 60_000);
    this.cache = options.cache ?? null;
  }

  start(): void {
    if (this.timer) return;
    this.stopped = false;
    this.epoch++;
    this.timer = setInterval(() => { void this.tick(); }, this.pollIntervalMs);
    this.timer.unref();
    void this.refresh();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stopped = true;
    this.epoch++;
    this.controller?.abort();
    this.listeners.clear();
    await this.task;
    this.current = null;
    this.identity = null;
  }

  subscribe(listener: (status: ConsoleReadModelStatus) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  status(): ConsoleReadModelStatus {
    const current = this.current;
    return {
      version: current ? hash([current.namespace, current.revision, current.report.capturedAt]) : null,
      capturedAt: current?.report.capturedAt ?? null, running: this.timer !== null, refreshing: this.task !== null,
      ...(this.lastError ? { lastError: this.lastError } : {}),
    };
  }

  private emit(): void {
    const status = this.status();
    for (const listener of this.listeners) { try { listener(status); } catch {} }
  }

  private usable(snapshot: Snapshot | null, now: number): snapshot is Snapshot {
    return !!snapshot && snapshot.report.capturedAt <= now && now - snapshot.report.capturedAt < this.maxAgeMs;
  }

  private key(identity: ConsoleReadModelIdentity): string {
    return `console-read:v2:${hash([this.name, identity.namespace, identity.revision])}`;
  }

  private async observe(signal?: AbortSignal): Promise<ConsoleReadModelIdentity> {
    const sequence = ++this.readSequence, epoch = this.epoch;
    const identity = signal ? await abortable(() => this.source.readVersion(signal), signal) : await this.source.readVersion();
    if (!validIdentity(identity)) throw new TypeError('Console read-model requires a dataset namespace and revision');
    if (epoch !== this.epoch || this.stopped) throw new Error('Console read-model stopped');
    if (sequence < this.observedSequence && this.identity) return this.identity;
    this.observedSequence = sequence;
    if (this.identity && this.identity.namespace !== identity.namespace) this.current = null;
    this.identity = { namespace: identity.namespace, revision: identity.revision };
    return this.identity;
  }

  private async bounded<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (this.cacheUnavailableUntil > this.clock()) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([operation(), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Console read-model cache timed out')), CACHE_TIMEOUT_MS);
      })]);
    } catch {
      this.cacheUnavailableUntil = this.clock() + CACHE_FAILURE_BACKOFF_MS;
      return undefined;
    } finally { if (timer) clearTimeout(timer); }
  }

  private async readShared(identity: ConsoleReadModelIdentity, now: number): Promise<Snapshot | null> {
    if (!this.cache) return null;
    const value = await this.bounded(() => this.cache!.get(this.key(identity)));
    if (!record(value) || Object.keys(value).length !== 6 || value.version !== 1 || value.name !== this.name
      || value.namespace !== identity.namespace || value.revision !== identity.revision || !record(value.report)
      || Object.keys(value.report).length !== 1 || typeof value.report.capturedAt !== 'number' || !Number.isFinite(value.report.capturedAt)
      || !Object.hasOwn(value, 'body') || Buffer.byteLength(JSON.stringify(value)) > MAX_BYTES) return null;
    const snapshot: Snapshot = { version: 1, name: this.name, namespace: identity.namespace, revision: identity.revision,
      report: { capturedAt: value.report.capturedAt }, body: value.body };
    return this.usable(snapshot, now) ? snapshot : null;
  }

  private adopt(snapshot: Snapshot): void {
    if (!sameIdentity(this.identity, snapshot) || !this.usable(snapshot, this.clock())) return;
    const current = this.current;
    if (current && current.namespace === snapshot.namespace && current.report.capturedAt > snapshot.report.capturedAt) return;
    if (current && sameIdentity(current, snapshot) && current.report.capturedAt === snapshot.report.capturedAt) return;
    this.current = structuredClone(snapshot);
    this.emit();
  }

  async latest(): Promise<ConsoleReadModelResult | null> {
    if (this.stopped) return null;
    const epoch = this.epoch;
    let identity: ConsoleReadModelIdentity;
    let versionFailed = false;
    try { identity = await this.observe(); }
    catch {
      if (epoch !== this.epoch || this.stopped) return null;
      this.lastError = 'Console read-model revision is unavailable';
      versionFailed = true;
      if (!this.identity) return null;
      identity = this.identity;
    }
    const now = this.clock();
    if (!this.usable(this.current, now) || !sameIdentity(this.current, identity) || now - this.current.report.capturedAt >= this.refreshIntervalMs) {
      const shared = await this.readShared(identity, now);
      if (epoch !== this.epoch || this.stopped) return null;
      if (shared) this.adopt(shared);
    }
    const current = this.current;
    const usable = this.usable(current, this.clock());
    const stale = versionFailed || !usable || !sameIdentity(current, identity) || this.clock() - current.report.capturedAt >= this.refreshIntervalMs;
    if (stale) void this.refresh();
    if (!usable) return null;
    return { body: structuredClone(current.body), revision: current.revision, capturedAt: current.report.capturedAt, stale, refreshing: stale && this.task !== null };
  }

  tick(): Promise<void> { return this.refresh(); }

  refresh(force = false): Promise<void> {
    if (this.stopped) return Promise.resolve();
    if (this.task) return this.task;
    const epoch = this.epoch, controller = new AbortController();
    this.controller = controller;
    const active = () => epoch === this.epoch && !controller.signal.aborted && !this.stopped;
    const run = async () => {
      try {
        const identity = await this.observe(controller.signal);
        if (!active()) return;
        const now = this.clock();
        const shared = await this.readShared(identity, now);
        if (!active()) return;
        if (shared) this.adopt(shared);
        if (!force && this.usable(this.current, now) && sameIdentity(this.current, identity)
          && now - this.current.report.capturedAt < this.refreshIntervalMs) { this.lastError = undefined; return; }
        const capturedAt = this.clock();
        const loaded = await abortable(() => this.source.load(capturedAt, controller.signal), controller.signal);
        if (!active()) return;
        const latest = await this.observe(controller.signal);
        if (!active()) return;
        if (!validIdentity(loaded) || !sameIdentity(identity, loaded) || !sameIdentity(loaded, latest)) {
          this.lastError = 'Console read-model changed during refresh';
          return;
        }
        const raw: Snapshot = { version: 1, name: this.name, namespace: loaded.namespace, revision: loaded.revision,
          report: { capturedAt: loaded.capturedAt ?? capturedAt }, body: loaded.body };
        if (!Number.isFinite(raw.report.capturedAt) || !this.usable(raw, this.clock())) throw new Error('Invalid snapshot timestamp');
        const encoded = JSON.stringify(raw);
        if (Buffer.byteLength(encoded) > MAX_BYTES) throw new Error('Console read-model is too large');
        const snapshot = JSON.parse(encoded) as Snapshot;
        if (!Object.hasOwn(snapshot, 'body')) throw new Error('Console read-model has no body');
        this.adopt(snapshot);
        this.lastError = undefined;
        const remaining = Math.floor(snapshot.report.capturedAt + this.maxAgeMs - this.clock());
        if (this.cache?.setIfNewer && remaining > 0 && active() && sameIdentity(this.identity, snapshot)) {
          await this.bounded(() => this.cache!.setIfNewer!(this.key(snapshot), snapshot, remaining, snapshot.report.capturedAt));
        }
      } catch { if (active()) this.lastError = 'Console read-model refresh failed'; }
    };
    const task = run();
    this.task = task;
    void task.finally(() => {
      if (this.task === task) this.task = null;
      if (this.controller === controller) this.controller = null;
    });
    return task;
  }
}
