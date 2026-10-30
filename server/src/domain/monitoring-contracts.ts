import type { IncomingMessage, ServerResponse } from 'node:http';
import type { BackendRepository, BackendState } from '../services/backend-contracts.js';
import type { MetricsCache } from './host-metrics-contracts.js';

/** Existing extensible persisted JSON; nested views are interpreted at their original boundaries. */
export interface MonitoringRow extends Record<string, unknown> {
  id?: unknown; name?: unknown; created_at?: unknown; updated_at?: unknown;
  group_ids?: unknown[]; stats?: MonitoringRow | null; sasl?: MonitoringRow | null;
  scopes?: MonitoringRow | null; capture?: MonitoringRow | null; fields?: MonitoringRow | null;
}
export type MonitoringState = BackendState & Record<string, MonitoringRow[]>;
export type MonitoringRequest = IncomingMessage & { body?: unknown };
export type MonitoringJson = ((response: ServerResponse, status: number, value: unknown) => unknown) | null | undefined;
export type MonitoringError = ((response: ServerResponse, status: number, code: string, message?: unknown, details?: unknown) => unknown) | null | undefined;
export type MonitoringReadJson = ((request: MonitoringRequest) => Promise<MonitoringRow>) | null | undefined;
export interface MonitoringContext {
  req: MonitoringRequest; res: ServerResponse; u?: MonitoringRow | null; url: URL | string;
  store: BackendRepository; cache?: MetricsCache | null; json?: MonitoringJson; error?: MonitoringError;
  readJson?: MonitoringReadJson; text?: MonitoringJson;
}
export interface MonitoringHandlerContext extends Omit<MonitoringContext, 'url' | 'u'> { params: URLSearchParams; pathname: string }
export interface ChannelConfig {
  recipients?: unknown[]; subject?: unknown; body_template: unknown; url?: string;
  headers?: Record<string, string>;
}

export interface MonitoringLog extends MonitoringRow { response_status: number; blocked: boolean; latency_ms: number | null; first_token_ms: number | null; total_tokens: number; cost_usd: number }
