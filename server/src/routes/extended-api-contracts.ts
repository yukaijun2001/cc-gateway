import type { IncomingMessage, ServerResponse } from 'node:http';
import type { BackendRecord, BackendRepository, BackendState } from '../services/backend-contracts.js';
import type { JsonResponse, ErrorResponse } from './http-contracts.js';
/** View of pre-existing extensible JSON. No new coercion/validation is added. */
export interface ExtendedRecord extends BackendRecord {
  id?: string; provider?: unknown; auth_kind?: unknown; inference_backend?: unknown; deleted_at?: string | null; role?: string; vendor_role?: string; status?: string;
  created_at?: string; updated_at?: string; createdAt?: string; timestamp?: string;
  owner_user_id?: string | null; parent_vendor_id?: string | null; agent_id?: string | null;
  name?: unknown; permissions?: {includes?(value: string): boolean} | null;
  config?: ExtendedRecord; stats?: ExtendedRecord; session_slots?: ExtendedRecord;
  policy?: ExtendedRecord; options?: ExtendedRecord; updates?: ExtendedRecord;
  usage?: ExtendedRecord; model_usage?: ExtendedRecord | null; creation_counts?: ExtendedRecord;
  value?: ExtendedRecord; account?: ExtendedRecord; organization?: ExtendedRecord;
  tools?: ExtendedRecord[]; system_blocks?: unknown[]; items?: Array<ExtendedRecord & {access_token: string}>;
  vendor_ids?: unknown[]; group_ids?: unknown[]; cc_template_ids?: unknown[]; policy_template_ids?: unknown[];
  session_keys?: string[]; proxy_source?: import('../domain/oauth-account-contracts.js').OnboardingInput['proxy_source']; results?: ExtendedRecord[]; gateway_leases?: ExtendedRecord[];
}
export interface ExtendedState extends BackendState {
  [key: string]: unknown;
  vendors: ExtendedRecord[]; oauthAccounts: ExtendedRecord[]; outboundProxies: ExtendedRecord[];
  policyTemplates: ExtendedRecord[]; disguiseTemplates: ExtendedRecord[]; tlsProfiles: ExtendedRecord[];
  onboardingQueue: ExtendedRecord[]; onboardingTasks: ExtendedRecord[]; onboardingRuns: ExtendedRecord[]; onboardingEvents: ExtendedRecord[];
  bulkRuns: ExtendedRecord[]; oauthStates: ExtendedRecord[]; clients: ExtendedRecord[]; logs: ExtendedRecord[]; usage: ExtendedRecord[];
  users: ExtendedRecord[]; sessions: ExtendedRecord[]; settings: ExtendedRecord[]; auditLogs: ExtendedRecord[];
}
export interface ExtendedStore extends Omit<BackendRepository, 'collection' | 'get' | 'update' | 'find' | 'read' | 'transact'> {
  read(): Promise<ExtendedState>;
  collection(name: string): Promise<ExtendedRecord[]>;
  find(name: string, fn: (row: ExtendedRecord) => unknown): Promise<ExtendedRecord[]>;
  get(name: string, id: unknown): Promise<ExtendedRecord | null>;
  update(name: string, id: unknown, fn: (row: ExtendedRecord) => ExtendedRecord): Promise<ExtendedRecord>;
  transact<T>(fn: (state: ExtendedState) => T | Promise<T>): Promise<T>;
}
export interface ExtendedContext {
  req: IncomingMessage & {method: string}; res: ServerResponse; url: URL; store: ExtendedStore;
  u: ExtendedRecord; json: JsonResponse; error: ErrorResponse;
  readJson(req: IncomingMessage): Promise<ExtendedRecord>;
  text?: (res: ServerResponse, status: number, body: string) => unknown;
  modelDiscovery?: import('../domain/model-discovery.js').ClaudeModelDiscovery;
  revalidateAccountReportUser?(): Promise<ExtendedRecord | null>;
  accountReportEvents?: { heartbeatMs?: number };
  prefetchConsolePaths?(paths: string[], user: ExtendedRecord): void;
}
export type ExtendedFailure = Error & {status?: number; code?: string; detail?: BackendRecord};
