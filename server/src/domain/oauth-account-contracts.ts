import type { Actor, BackendRecord, BackendRepository, BackendState } from '../services/backend-contracts.js';
export interface OAuthImportState extends BackendState {
  policyTemplates: BackendRecord[]; disguiseTemplates: BackendRecord[]; outboundProxies: BackendRecord[];
  onboardingQueue: BackendRecord[]; oauthStates: BackendRecord[];
}
export interface OAuthImportOptions {
  store: BackendRepository; user: Actor; input?: BackendRecord; env?: NodeJS.ProcessEnv;
  clock?: () => number; onboardingQueueId?: unknown;
}
export interface IdentityProbe {status: string; ok: boolean; http_status: number | null; checked_at?: string}
export type OAuthFailure = Error & {status?: number; code?: string; detail?: BackendRecord};
/** Legacy dynamic JSON shapes are typed only at the original read sites. */
export interface OnboardingInput extends BackendRecord {
  proxy_source?: {mode?: string; existing_ids?: unknown[]; assigned_ids?: unknown[]; exclude_ids?: unknown[]; preferred_ids?: unknown[]};
  session_key_count?: number; session_keys?: string[]; items?: Array<BackendRecord & {access_token: string; name?: unknown; key?: string}>;
}
export interface ClaudeIdentity {email: string; account_uuid: unknown; organization_uuid: unknown; subscription_info: unknown}
export interface SessionTokenInfo extends BackendRecord {account_uuid: unknown; organization_uuid: unknown; expires_at: string | null}
export interface ProxyBinding extends BackendRecord {outbound_proxy_mode?: string; outbound_proxy_id?: unknown; proxyUrl?: string}
export interface OAuthToken extends BackendRecord {access_token: string; refresh_token?: string; expires_in?: unknown}
export interface OAuthResult {ok: boolean; code?: string; token?: OAuthToken; http_status?: number | null; body?: BackendRecord}
export type OnboardingStore = BackendRepository;
export interface OnboardingOptions {store: OnboardingStore; user?: Actor; input?: OnboardingInput; accountId?: unknown; account?: BackendRecord | null; mode?: string; kind?: string; onboardingQueueId?: unknown}
