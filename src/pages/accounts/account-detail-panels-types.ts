import type { ComponentType } from 'react';
import type { DetailNotice, ReauthorizedAccountResult } from './account-details-types.ts';
export interface AccountSlot {slot_index: number;status: string;derived_session_id?: string | null;reuse_count: number;last_used_at?: string | null;created_at?: string | null;bound_clients: string[]}
export interface AccountSlotEvent {slot_index: number;created_at?: string | null;action: string;client_name?: string | null;evicted_client?: string | null;reuse_number?: number;idle_duration_ms?: number}
export interface AccountSessionSlotsProps {slots: AccountSlot[];max: number | null;history: AccountSlotEvent[];policyVisible?: boolean}
export interface DisguiseTemplate {id: string;name: string;source?: string;is_default?: boolean;tools_count?: number}
export interface AccountDisguiseStatus {status: string;template_id?: string | null;template_source?: string | null;template_name?: string | null;template_description?: string | null;source_ua?: string | null;learned_at?: string | null;tools_count?: number;system_blocks_count?: number;tool_names?: string[];using_defaults?: boolean}
export interface AccountDisguisePanelProps {data: AccountDisguiseStatus | null;templates: DisguiseTemplate[] | null;onClear(): void;onBind(id: string): void;busy: boolean;notice: DetailNotice | null;onNoticeClose(): void;onRetry?(): void}
export interface AccountDockerPanelProps {accountId: string}
export interface ReauthorizeAccountProps {open: boolean;accountId: string;accountName: string;provider: string;credentialKind: string | null;inferenceBackend?: string;onClose(): void;onSuccess(value: ReauthorizedAccountResult): void}
export interface AccountDetailPanelsDependencies {
  Components: {id: ComponentType<{notice: DetailNotice;onClose(): void}>;NZ: ComponentType<AccountDockerPanelProps>};
  At: {alert(message: string, options: {title: string}): unknown};
  XF(error: unknown): string | null;
  Tf(text: string): Promise<unknown>;
}
