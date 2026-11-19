import type {BulkRefreshRun,BackendSwitchRun} from './dialogs.tsx';
import type { ComponentType, ReactNode } from 'react';
import type { AccountRequestOptions } from './request-options-types.ts';
import type { GroupRecord } from '../../api/groups.ts';
import type { ResourceTransport, JsonObject, JsonValue } from '../../api/resource-transport.ts';
import type { AccountModelUsageData } from './account-display-types.ts';
import type { ConsoleUser } from '../../store/console-state.ts';
import type { AccountModelUsageResult } from '../../components/console-widgets.tsx';
import type { AccountRow, AccountSort, AccountPolicy } from './account-types.ts';
import type { AccountReportMetadata } from '../../api/account-report-types.ts';
export type { AccountPolicy } from './account-types.ts';
export interface AccountUsageWindows { [window: string]: number | string | null | undefined }
export interface AccountRecord extends AccountRow { provider: string; health_status: string; oauth_credential_kind?: string | null; options?: AccountRequestOptions; max_sessions: number; max_retries: number; weight?: number; max_daily_cost?: number; req_24h: number; ok_24h: number; limited_24h: number; recovery_attempts?: number; usage_windows?: AccountUsageWindows; recent_request?: { is_root?: boolean; request_family?: string; shape_profile?: string; operation_id?: string; method?: string; streaming?: boolean; path?: string } | null; stats: AccountRow['stats'] & { errors?: number; cooldown_remaining_seconds: number; disguise?: { learned?: boolean; tools_count?: number } } }
export interface AccountOwner { id?: string; username?: string; email?: string | null; status?: string; vendor_role?: string; parent_vendor_name?: string | null }
export interface AccountListSummary { rpm: number; daily_cost: number; concurrent: number; available_accounts: number; cooldown_accounts: number; total_rows: number }
export interface AccountPagination { page: number; page_size: number; total_rows: number; total_pages: number; from: number; to: number }
export interface AccountListResponse extends AccountReportMetadata { accounts?: AccountRecord[]; summary?: AccountListSummary | null; pagination?: AccountPagination; account_policy_visible?: boolean; model_usage?: AccountModelUsageResult }
export interface AccountTodaySummary extends AccountReportMetadata { total_cost?: number; total_cost_7d?: number; total_cost_30d?: number; avg_multiplier?: number; cache_hit_rate_upstream?: number; cache_hit_rate_client?: number }
export interface ScopedSummary { scope: string; value: AccountTodaySummary }
export interface ScopedLoading { scope: string; loading: boolean; error: string | null }
export interface AccountPoolSummary { can_view_pool_accounts?: boolean; global: { rpm: number; concurrent: number }; pool: { available_accounts: number }; own: { available_accounts: number } }
export interface EffectiveCapacity { effective_fable_accounts: number | null; effective_non_fable_accounts: number | null; quota_detail_failures: number; missing_quota_accounts: number; eligible_accounts: number; counted_accounts: number; collected_at: string; oldest_utilization_updated_at?: string | null }
export interface ArchiveAccount { id: string; name: string; status: string }
export type BulkRun = BulkRefreshRun | BackendSwitchRun;
export interface AccountUsageResponse { usage_windows?: Record<string, AccountUsageWindows> }
export type AccountOptions = AccountRequestOptions;
export type ModelUsage = AccountModelUsageData;
export interface ModelUsageSummary { accounts: Record<string, ModelUsage>; summary?: ModelUsage | null; generated_at?: string | null; loading: boolean; error?: string | null; message?: string | null }
export interface OwnerOption { value: string; label: string; [key: string]: unknown }
export interface AccountOwnership { canEditOwner: boolean; canSwitchBackend: boolean; groupSelectionRequired: boolean; canToggleGlobalProxySwitch: boolean }
export interface AccountPageComponents {
  u3: ComponentType<{provider: string}>; d3: ComponentType;
  XB: ComponentType<{name: string; type?: string | null; size?: number}>;
  c6: ComponentType<{row: AccountRecord; compact?: boolean}>;
  _f: ComponentType<{usage?: ModelUsage | null; model: string; generatedAt?: string | null}>;
  $v: ComponentType<{label: ReactNode; value: ReactNode}>;
  da: ComponentType<{label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: string; onClick?(): void; title?: string}>;
  dx: ComponentType<{usage?: ModelUsage | null; generatedAt?: string | null; loading: boolean; error?: string | null; message?: string | null; scopeLabel: string; onRefresh(): void}>;
  $B: ComponentType<{'aria-label'?: string; value: string; onChange(value: string): void; emptyLabel: string; searchPlaceholder: string; options: OwnerOption[]}>;
  Tee: ComponentType<{row: AccountRecord; modelUsage?: ModelUsage; modelUsageGeneratedAt?: string | null; modelUsageLoading?: boolean; usageLoading?: boolean; groups: GroupRecord[]; onOpen(): void; onReauthorize?: () => void; selectable: boolean; selected: boolean; onSelect(value: boolean): void; accountPolicyVisible: boolean}>;
  r6: ComponentType<{open: boolean; accountId: string; accountName: string; provider: string; credentialKind: string | null; inferenceBackend: string; onClose(): void; onSuccess(): void}>;
  JF: ComponentType<{accounts: ArchiveAccount[]; mode: string; busy: boolean; onClose(): void; onConfirm(value: boolean): Promise<void>}>;
  GZ: ComponentType<{accountId: string | null; readOnly: boolean; groups: GroupRecord[]; open: boolean; onClose(): void; onChange(): void; canSwitchBackend: boolean; groupSelectionRequired: boolean}>;
  fee: ComponentType<{open: boolean; onClose(): void; onSuccess(): void; groups: GroupRecord[]; canSwitchBackend: boolean; groupSelectionRequired: boolean; vendorLimitedPolicy: boolean; accountPolicyVisible: boolean; accountPolicyEditable: boolean}>;
  $4: ComponentType<{enabled: boolean; rules: string; onChange(enabled: boolean, rules: string): void}>;
  Aee: ComponentType<{open: boolean; selectedRows: AccountRecord[]; authKind: string; backend: string; provider: string; policy: AccountPolicy; options: AccountOptions; busy: boolean; onPolicyChange(value: AccountPolicy): void; onOptionsChange(value: AccountOptions): void; onClose(): void; onSave(): void; groups: GroupRecord[]; groupOverride: boolean; groupIds: string[]; groupSelectionRequired: boolean; groupError: string; vendorLimited: boolean; onGroupOverrideChange(value: boolean): void; onToggleGroup(value: string): void}>;
  Oee: ComponentType<{run: BulkRefreshRun | null; onClose(): void}>;
  WF: ComponentType<{open: boolean; mode: string; accountCount: number; disabledCount: number; busy: boolean; onClose(): void; onConfirm(value: {force: boolean; includeDisabled: boolean}): void}>;
  mee: ComponentType<{run: BackendSwitchRun | null; onClose(): void}>;
}
export interface AccountsPageDependencies {
 Components: AccountPageComponents;
 At: {alert(message: string, options?: {title?: string}): unknown; confirm(message: string, options: {title: string; okLabel: string; danger: boolean}): Promise<boolean>};
 Mk(user: ConsoleUser | null | undefined): AccountOwnership;
 Xp: number; See(): string; kee(): string[]; Qr: AccountPolicy; xy: string; La: AccountOptions; i6: string; a6: string; l6: string[];
 Bee(input: {pending: boolean; lastStartedAt: number; now: number}): boolean; Eee: number;
 fV(value: unknown, fallback: number): number;
 W4(ids: string[], owner: string, enabled: boolean, revision: number, seed?: {key: string; value: AccountModelUsageResult}): ModelUsageSummary;
 uV(rows: AccountRecord[], options: {query: string; statusFilter: string; recoveryWindow: string; fableRecoveryWindow: string}): AccountRecord[];
 pV(rows: AccountRecord[], sort: AccountSort): AccountRecord[];
 vV(rows: AccountRecord[], page: number, size: number): {rows: AccountRecord[]; page: number; pageSize: number; totalRows: number; totalPages: number; from: number; to: number};
 Ed(rules: string): string | null; aV(rows: AccountRecord[]): boolean; jV(rows: AccountRecord[]): boolean;
 Gi(value?: string | null): string; Cd(value?: string | null): string; xee(row: AccountRecord): AccountPolicy; Nee(authKind: string, options?: AccountRequestOptions): AccountOptions;
 _V(user: ConsoleUser | null | undefined, groups: string[]): string | null;
 gee(policy: AccountPolicy, options: AccountOptions, groupOverride: boolean, groups: string[], config: {vendorLimited: boolean}): Partial<AccountPolicy> & {options?: unknown;group_ids?: string[]};
 Bf: string; lV(rows: AccountRecord[]): string;
 VF(request: ResourceTransport['requestJson'], config: {mode: string; ids: string[]}, force: boolean): Promise<unknown>;
 hd(subscription: AccountRecord['subscription_info']): string; ux(value?: string | null): string | null;
 eS(value: string): string; tS(value: string): string; rS(value: string): string; o6(row: AccountRecord): ReactNode;
 J4(used: number, max: number, visible: boolean): {text: string; tone: string} | null;
 JB(value: number): string; Zp(value?: string | null): string; fo(value?: string | null): string; R0(user: ConsoleUser | null | undefined, row: AccountRecord): boolean;
 Mh: string[]; wee(value: string): string; Lk(value: number): string; jee(value?: string | null): string;
 q4(value: number): string; hV(value?: number): string; oV(owners: AccountOwner[], includePlatform: boolean): OwnerOption[]; cV(owners: AccountOwner[], current: string): OwnerOption[];
 bee(sort: AccountSort): string; Cee(value: string): AccountSort; Zk: {value: string; label: string; sort: AccountSort}[]; yee: {value: string; label: string; sort: AccountSort}[];
 _ee: Record<string, string>; dj: string[]; hj(columns: string[]): string[]; uf: string[]; uj: number[]; i3: {value: string; label: string}[];
}
