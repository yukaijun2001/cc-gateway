import type {AccountCostWindows, AccountModelUsageResult, AccountModelUsageSeed} from '../../components/console-widgets.tsx';
import type { AccountSlot, AccountSlotEvent, AccountSessionSlotsProps, AccountDisguisePanelProps, AccountDisguiseStatus, DisguiseTemplate, AccountDockerPanelProps, ReauthorizeAccountProps } from './account-detail-panels-types.ts';
import type { ComponentType, ReactNode } from 'react';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { GroupRecord } from '../../api/groups.ts';
import type { JsonObject, JsonValue, ResourceTransport } from '../../api/resource-transport.ts';
import type { AccountRequestOptions } from './request-options-types.ts';
import type { AccountRow, AccountStats, AccountSubscription, AccountPolicy, AccountWindow } from './account-types.ts';
import type { AccountRecord, ModelUsageSummary } from './page-types.ts';
import type { ArchiveAccountsDialogProps, RefreshTokenDialogProps, PolicyEditorProps, RequestOptionsEditorProps } from './dialogs.tsx';
import type { AccountReportMetadata } from '../../api/account-report-types.ts';
import type { AccountModelUsageData } from './account-display-types.ts';
export interface DetailNotice { scope: string; tone: string; message: string }
export type DetailOptions = AccountRequestOptions;
export interface DetailProxy { id: string; name: string; bound_account_limit?: number; bound_account_count?: number; [key: string]: unknown }
export interface DetailError { id?: string; trace_id?: string | null; created_at: string; request_model?: string | null; response_status?: number | null; block_reason?: string | null; block_source?: string | null; error_message?: string | null; reason?: string | null; stream_terminal_state?: string | null; failure_history_source?: 'request_logs' | 'usage_records' }
export interface DetailAccount extends AccountRecord {
  max_concurrent: number; max_rpm: number; max_tpm: number;
  options?: DetailOptions; docker_machine_auth_code?: string | null;
  canonical_identity?: string | { email?: string | null } | null;
  outbound_proxy_name?: string | null;
  si_token_info?: { account_uuid?: string; organization_uuid?: string; workspace_uuid?: string; session_id?: string; environment_kind?: string; role?: string; issued_at?: string; expires_at: string } | null;
  si_auto_refresh_available?: boolean; si_auto_refresh_error?: string | null;
}
export interface AccountDetailsData extends AccountReportMetadata {
  account: DetailAccount; account_policy_visible?: boolean;
  stats: AccountStats & { daily_req: number; daily_tok: number; daily_cost: number; concurrent: number; rpm: number; tpm: number; active_sessions: number; cooldown_remaining_seconds: number; claude_utilization_updated_at?: string | null; openai_codex_usage_updated_at?: string | null };
  cost_windows?: AccountCostWindows | null;
  skip_log: { at: string; reason: string; count: number }[];
  recent_errors: DetailError[];
  recent_errors_has_more?: boolean;
  failure_history_deferred?: boolean;
  model_usage?: AccountModelUsageResult;
}
export interface AccountFailureHistory { recent_errors: DetailError[]; recent_errors_has_more?: boolean }
export interface SessionSlotsData { max_sessions: number | null; slots: AccountSlot[]; history?: AccountSlotEvent[] }
export interface TokenMetadata { changed?: boolean; masked?: string | null; [field: string]: unknown }
export interface RefreshAccountResult { validity_extended?: boolean; force_refresh?: boolean; reused_db_token?: boolean; access_token?: TokenMetadata; refresh_token?: TokenMetadata; expires_at?: string | null }
export interface ReauthorizedAccountResult { oauth_flow?: string; credential_changed?: boolean; usage_fetched?: boolean; account: { status: string; token_revision?: number } }
export interface AccountDetailSnapshot {
  account: AccountRecord; modelUsage?: AccountModelUsageData | null; modelUsageGeneratedAt?: string | null;
  report?: AccountReportMetadata | null; identityRevision: number; actorId: string; scopeKey: string;
}
export interface AccountDetailsProps { accountId: string | null; readOnly?: boolean; groups: GroupRecord[]; open: boolean; onClose(): void; onChange(): void; canSwitchBackend?: boolean; groupSelectionRequired?: boolean; initialSnapshot?: AccountDetailSnapshot | null }
export interface DetailTabProps { active?: boolean; onClick?(): void; children?: ReactNode }
export interface AccountDetailsComponents {
  Oh: ComponentType<{label: string; value: ReactNode}>;
  fT: ComponentType<{cw: AccountCostWindows}>;
  Dh: ComponentType<{label: string; percentage: number | null; color: string; resetIn: string; emptyLabel?: string}>;
  qm: ComponentType<{label: string; value: ReactNode}>;
  qZ: ComponentType<AccountSessionSlotsProps>;
  KZ: ComponentType<AccountDisguisePanelProps>;
  hx: ComponentType<PolicyEditorProps<AccountPolicy>>;
  Pf: ComponentType<RequestOptionsEditorProps<DetailOptions>>;
  id: ComponentType<{notice: DetailNotice | null; onClose(): void}>;
  EZ: ComponentType<AccountDockerPanelProps>;
  JF: ComponentType<ArchiveAccountsDialogProps>;
  WF: ComponentType<RefreshTokenDialogProps>;
  r6: ComponentType<ReauthorizeAccountProps>;
}
export interface AccountDetailsDependencies {
 Components: AccountDetailsComponents;
 W4(ids: string[], owner: string, enabled: boolean, revision: number, seed?: AccountModelUsageSeed): ModelUsageSummary;
 Qr: AccountPolicy; La: DetailOptions;
 HZ(account: DetailAccount): AccountPolicy; zZ(auth: string, value?: DetailOptions): DetailOptions;
 fj(proxies: DetailProxy[], backend: string): DetailProxy[];
 zV(proxies: DetailProxy[], current: DetailProxy | null): DetailProxy[];
 UV(account: DetailAccount, backend: string): DetailProxy | null;
 UZ(left: AccountPolicy, right: AccountPolicy): boolean;
 VF(request: ResourceTransport['requestJson'], input: {mode: string;ids: string[]}, force: boolean): Promise<unknown>;
 bV(input: {policy: AccountPolicy;outboundProxyId: string;policyVisible: boolean}): JsonObject;
 hT(token?: TokenMetadata): string;
 At: {confirm(message: string, options: {danger?: boolean;title?: string;okLabel?: string;cancelLabel?: string}): Promise<boolean>};
 dT(window?: AccountWindow | null): string;
 IZ(value: string): string; uT(value: string): string; $Z(value: string): string; FZ(value: string): string;
 Ed(value?: string): string | null;
}
export type DetailColumns = ConsoleColumn<DetailError>[];
