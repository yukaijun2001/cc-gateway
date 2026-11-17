import type {AccountPolicy} from './account-types.ts';
import type {AccountRequestOptions} from './request-options-types.ts';
import type {JsonValue} from '../../api/resource-transport.ts';
/** Policy extensions are retained by the original forms and serialized unchanged. */
export interface AccountMutationPayload extends Partial<AccountPolicy> {
 options?: AccountRequestOptions;group_ids?: string[];outbound_proxy_id?: string | null;
 outbound_proxy_mode?: string;cc_template_id?: string | null;inference_backend?: string;
 provider?: string;oauth_flow?: string;name?: string | null;overwrite_existing?: boolean;
 replace_outbound_proxy?: boolean;policy_template_id?: string | null;
}
export interface AccountTokenImportPayload extends AccountMutationPayload {
 items: {name?: string;access_token?: JsonValue}[];expires_at?: number;
}
export interface AccountSessionImportPayload extends AccountMutationPayload {
 session_keys: string[];proxy_source: {mode: string;assigned_ids?: string[];existing_ids?: string[];exclude_ids?: (string|null)[];preferred_ids?: (string|null)[]};
 name_prefix?: string;convert_to_si?: boolean;
}
export interface AccountBulkUpdatePayload {account_ids: string[];updates: Partial<AccountPolicy> & {options?: unknown;group_ids?: string[]}}
