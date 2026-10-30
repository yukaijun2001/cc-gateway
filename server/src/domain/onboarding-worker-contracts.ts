import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
/** Views of legacy persisted JSON at the worker boundary, not new validators. */
export interface WorkerRecord extends BackendRecord {
  stats?: { cooldown_until?: string; cooldown?: unknown } | null;
  config?: WorkerRecord | null;
  status?: string;
  health_status?: string;
  cooldown_until?: string;
  last_run_at?: string;
  created_at?: string;
  updated_at?: string;
  session_key_enc?: string;
  account?: { id?: unknown } | null;
  gateway_leases?: Array<{ id?: unknown; expires_at?: unknown } | null>;
  results?: WorkerRecord[];
}
export interface WorkerState {
  enabled: boolean; running: boolean; started_at: string | null; last_tick_at: string | null;
  last_error: unknown; processed: number; succeeded: number; failed: number;
}
export interface WorkerStore {
  collection(name: string): Promise<WorkerRecord[]>;
  get(name: string, id: unknown): Promise<WorkerRecord | null>;
  insert<T extends BackendRecord>(name: string, record: T): Promise<T>;
  update(name: string, id: unknown, update: WorkerRecord | ((record: WorkerRecord) => WorkerRecord)): Promise<WorkerRecord>;
  transact<T>(operation: (state: { onboardingQueue: WorkerRecord[] }) => T | Promise<T>): Promise<T>;
}
export type WorkerLog = (entry: BackendRecord) => unknown;
export type ItemProcessor = (input: { store: WorkerStore; item: WorkerRecord; task: WorkerRecord | null; input: WorkerRecord; user: WorkerRecord }) => Promise<WorkerRecord | null> | WorkerRecord | null;
export interface WorkerItemOptions {
  store?: BackendRepository; item?: WorkerRecord; task?: WorkerRecord | null; user?: WorkerRecord | null;
  runId?: unknown; processItem?: ItemProcessor | null; log?: WorkerLog;
}
export interface WorkerQueueOptions {
  store?: BackendRepository; user?: WorkerRecord | null; limit?: unknown; concurrency?: unknown;
  claimTimeoutMs?: number; processItem?: ItemProcessor | null; log?: WorkerLog; shouldStop?: () => boolean;
}
export interface WorkerOptions {
  store?: BackendRepository; env?: NodeJS.ProcessEnv; user?: WorkerRecord | null;
  intervalMs?: unknown; concurrency?: unknown; firstDelayMs?: unknown; log?: WorkerLog; processItem?: ItemProcessor | null;
}
export interface WorkerItemResult extends WorkerRecord { status: string; queue_id: unknown }
export interface WorkerQueueResult { ok: boolean; processed: number; imported: number; duplicate: number; failed: number; results: WorkerItemResult[] }
