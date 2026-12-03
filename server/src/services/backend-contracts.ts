/** Original service accepts extensible JSON records. Fields remain unknown until
 * each existing operation interprets them; this is not a DTO validation layer. */
export type BackendRecord = Record<string, unknown>;
export type Actor = (BackendRecord & { id?: unknown; role?: unknown; vendor_role?: unknown; permissions?: { includes?(permission: string): boolean } | null }) | null | undefined;
export interface BackendState {
  users: BackendRecord[]; clients: BackendRecord[]; groups: BackendRecord[];
  plans: BackendRecord[]; subscriptions: BackendRecord[]; orders: BackendRecord[];
  verificationChallenges: BackendRecord[]; sessions: BackendRecord[];
  oauthAccounts: BackendRecord[]; usage: BackendRecord[]; logs: BackendRecord[];
  settings: BackendRecord[]; auditLogs: BackendRecord[];
  [name: string]: unknown;
}
export interface BackendRepository {
  init(): Promise<unknown>;
  read(): Promise<BackendState>;
  readCollections?(names: string[]): Promise<Record<string, unknown>>;
  consoleReadVersion?(): Promise<{ namespace: string; configuration: string; history: string }>;
  accountDirectory?(): Promise<BackendRecord[]>;
  accountPage?(orderedIds: string[], offset: number, limit: number): Promise<BackendRecord[]>;
  accountUsageAggregates?(options: import('../db/account-usage-aggregates.js').AccountUsageAggregateOptions): Promise<import('../db/account-usage-aggregates.js').AccountUsageAggregates | null>;
  accountUsageSnapshot?(options: import('../db/account-usage-aggregates.js').AccountUsageAggregateOptions): Promise<import('../domain/account-report-snapshots.js').AccountReportSnapshotResult | null>;
  startAccountReportSnapshots?(): void;
  stopAccountReportSnapshots?(): Promise<void>;
  refreshAccountReportSnapshots?(force?: boolean): Promise<void>;
  accountReportSnapshotStatus?(): import('../domain/account-report-snapshots.js').AccountReportSnapshotStatus;
  subscribeAccountReportSnapshots?(listener: (status: import('../domain/account-report-snapshots.js').AccountReportSnapshotStatus) => void): () => void;
  collection(name: string): Promise<BackendRecord[]>;
  clientPage?(options: { ownerId: string | null; includeDeleted: boolean; page: number; limit: number }): Promise<{ items: BackendRecord[]; total: number; page: number; limit: number }>;
  requestLogDetail?(id: string): Promise<BackendRecord | null>;
  pruneRequestLogs?(options: { before: string; batchSize?: number; expectedRetentionDays?: number }): Promise<{ deleted: number; hasMore: boolean }>;
  clearAuditLogs?(makeRecord: (deleted: number) => BackendRecord & { id: string }): Promise<number>;
  clientUsage?(ids: string[]): Promise<{ usage: BackendRecord[]; logs: BackendRecord[] }>;
  historyWindow?(name: 'logs' | 'usage', query?: { since?: string | number | Date | null; until?: string | number | Date | null; userId?: string | null; clientId?: string | null; accountIds?: string[] | null; filters?: Record<string, unknown> | null; limit?: number | null; cursorAt?: string | null; cursorId?: string | null }): Promise<BackendRecord[]>;
  consoleOverviewRollup?(options: { sinceMs: number; untilMs: number; extraLiveHours?: number[] }): Promise<{ points: import('../domain/console-overview-report.js').OverviewPoint[] } | null>;
  consoleDashboardRollup?(options: { userId: string; window: import('../domain/console-overview-report.js').DashboardWindow }): Promise<{ usage: import('../domain/console-overview-report.js').DashboardPoint[]; logs: import('../domain/console-overview-report.js').DashboardPoint[]; recentBlocks: BackendRecord[] } | null>;
  consoleClientSpend?(ids: string[]): Promise<Map<string, number> | null>;
  accountLifecycleLogs?(fromIso: string, toIso: string): Promise<import('../db/repository.js').AccountLifecycleLogSummary | null>;
  metricsSummary?(fromIso: string, toIso: string): Promise<import('../db/repository.js').MetricsSummaryResult | null>;
  cacheMonitorSummary?(sinceIso: string, untilIso: string): Promise<import('../db/repository.js').CacheMonitorSummaryResult | null>;
  find(name: string, predicate?: (record: BackendRecord) => unknown): Promise<BackendRecord[]>;
  get(name: string, id: unknown): Promise<BackendRecord | null>;
  insert<T extends BackendRecord>(name: string, record: T): Promise<T>;
  update(name: string, id: unknown, update: BackendRecord | ((record: BackendRecord) => BackendRecord)): Promise<BackendRecord>;
  remove(name: string, id: unknown): Promise<BackendRecord>;
  transact<T>(operation: (state: BackendState) => T | Promise<T>): Promise<T>;
}
export interface BackendOptions { env?: NodeJS.ProcessEnv; clock?: () => number; sessionTtlMs?: number }
export interface QueryOptions extends BackendRecord {
  page?: unknown; limit?: unknown; filter?: (record: BackendRecord) => boolean;
  sortBy?: string; direction?: string;
}
export interface CollectionOptions { items?: BackendRecord[]; users?: BackendRecord[]; total: number; page: number; limit: number }
export interface Capacity { enforced?: boolean; allowed?: boolean; reason?: string; limit?: number | null; count?: number | null }
export interface VerificationResult { access_token?: string; user?: BackendRecord | null; verified_token?: string; needs_username?: boolean; email?: string; expires_at?: unknown }
export interface VerificationFailure { status?: number; code: string; message: string }
export type ServiceFailure = Error & { status?: number; code?: string; details?: unknown };
