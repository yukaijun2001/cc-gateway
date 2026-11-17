import type {ComponentType} from 'react';
import type {LucideProps} from 'lucide-react';
import type {AccountPolicy} from '../accounts/account-types.ts';
import type {AccountRequestOptions} from '../accounts/request-options-types.ts';
import type {AccountPolicyEditorProps,AccountRequestOptionsEditorProps} from '../accounts/policy-editor-types.ts';
import type {JsonObject,JsonValue} from '../../api/resource-transport.ts';
export interface TemplateToast {message:string;tone:string}
export interface DisguiseTemplate {id:string;name:string;description?:string|null;source:string;source_ua?:string|null;tools?:JsonValue[];system_blocks?:JsonValue[];tool_names:string[];tools_count:number;is_default?:boolean;used_by:number;system_blocks_count:number;bound_accounts_count:number;bound_accounts:{id:string;name:string}[];created_at?:string|null;updated_at?:string|null;tls_profile_id?:string|null}
export type TlsArrayKey='cipher_suites'|'curves'|'point_formats'|'signature_algorithms'|'alpn_protocols'|'supported_versions'|'key_share_groups'|'psk_modes'|'extensions';
export type TlsProfile=JsonObject&{id:string;name:string;description?:string|null;enable_grease:boolean;is_default:boolean;is_builtin:boolean;ja3?:string|null;ref_count?:number;config_yaml?:string|null}&Record<TlsArrayKey,JsonValue[]>;
export interface PolicyTemplate {id:string;name:string;description?:string|null;group_ids:string[];policy:AccountPolicy;account_options:AccountRequestOptions;is_default?:boolean;created_at?:string|null;updated_at?:string|null;bound_accounts_count?:number;synced_accounts?:number}
export interface PolicyDraft {id:string|null;name:string;description:string;group_ids:string[];policy:AccountPolicy;account_options:AccountRequestOptions}
export interface TemplateDependencies {At:{alert(message:string):Promise<unknown>;confirm(message:string,options?:{danger?:boolean}):Promise<boolean>};zd(value:unknown,defaults?:AccountRequestOptions):AccountRequestOptions;La:AccountRequestOptions;Qr:AccountPolicy;Rk(source?:string):{tone:string;label:string};Components:Record<"f6"|"a_"|"Qee"|"rte"|"pd"|"m6"|"sS"|"i_",ComponentType<LucideProps>>&{hx:ComponentType<AccountPolicyEditorProps>;Pf:ComponentType<AccountRequestOptionsEditorProps>}}
