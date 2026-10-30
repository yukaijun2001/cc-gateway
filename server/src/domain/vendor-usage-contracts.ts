import type { IncomingMessage, ServerResponse } from 'node:http';
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import type { JsonResponse, ErrorResponse } from '../routes/http-contracts.js';
export interface UsageQueryInput extends BackendRecord { range?: string; since?: string; until?: string; granularity: string; owner_user_id?: unknown }
export interface UsageAggregate { cost: string; tokens: string; requests: number; model_usage: { opus: number; fable: number } }
export interface UsageQueryResult {
  totals: UsageAggregate; days: Array<UsageAggregate & {day: string}>;
  accounts: Array<UsageAggregate & { account_id: string; name: unknown }>;
  bucket_count: number; account_count: number; page_size: number;
}
export interface UsageQuery extends BackendRecord {
  id: string; status: string; created_at: string; input: UsageQueryInput; result?: UsageQueryResult;
}
export interface UsageQueryStore {
  collection(name: 'vendorUsageQueries'): Promise<UsageQuery[]>;
  collection(name: string): Promise<BackendRecord[]>;
  get(name: 'vendorUsageQueries', id: string): Promise<UsageQuery | null>;
  update(name: 'vendorUsageQueries', id: string, updater: (row: UsageQuery) => UsageQuery): Promise<UsageQuery>;
  remove(name: 'vendorUsageQueries', id: string): Promise<unknown>;
  transact<T>(fn: (state: {vendorUsageQueries: UsageQuery[]}) => T | Promise<T>): Promise<T>;
}
export interface UsageQueryContext {
  req: IncomingMessage; res: ServerResponse; store: BackendRepository; u: BackendRecord;
  json: JsonResponse; error: ErrorResponse; url: URL; readJson(req: IncomingMessage): Promise<BackendRecord>;
}
