import type {ProxyTestRun} from '../proxies/proxy-types.ts';
import type { ComponentType, ReactNode } from 'react';
import type { JsonObject, ItemsResult } from '../../api/resource-transport.ts';
import type { GroupRecord } from '../../api/groups.ts';
import type { AccountPolicy } from './account-types.ts';
import type { AccountRequestOptions } from './request-options-types.ts';
import type { AccountMutationPayload,AccountTokenImportPayload,AccountSessionImportPayload } from './account-mutation-types.ts';
export interface CreateAccountProps {open:boolean;onClose():void;onSuccess():void;groups:GroupRecord[];canSwitchBackend:boolean;groupSelectionRequired:boolean;vendorLimitedPolicy:boolean;accountPolicyVisible:boolean;accountPolicyEditable?:boolean}
export type CreateAccountOptions = AccountRequestOptions;
export interface CreatedAccount {id:string;name?:string|null;email?:string|null;account_uuid?:string|null;overwritten?:boolean;restored_from_archive?:boolean}
export interface AccountCreationSuccess {account_id:string;name?:string|null;email?:string;account_uuid?:string;overwritten?:boolean;restored_from_archive?:boolean}
export interface ImportResultItem {index:number;ok:boolean;status?:string;duplicate?:boolean;overwritten?:boolean;overwrite_allowed?:boolean;error?:string|null;error_code?:string|null;session_key_hint?:string;token_hint?:string;proxy_id?:string|null;account?:{id?:string;name?:string|null;expires_at?:string|number};[key:string]:unknown}
export interface ImportResult {total:number;ok:number;duplicate:number;failed:number;overwritten?:number;expires_at?:string|number;results:ImportResultItem[]}
export interface ImportSummary {succeeded:boolean;title:string;firstError?:string|null}
export interface ImportEntry extends JsonObject {name?:string;token?:string}
export interface ParsedTokenEntries {entries:ImportEntry[];invalidLines:number[]}
export interface ImportProxy {id:string;name:string;scheme:string;host:string;port:number;display_url?:string;status:string;health_status:string;last_health_latency_ms:number|null;last_health_error?:string|null;selectable:boolean;cooldown_until?:string|null;at_bound_account_limit?:boolean;bound_account_count:number;bound_account_limit:number;weight:number;created_at:string;bound_accounts?:{name:string;status:string}[];[key:string]:unknown}
export interface ProxyAssignment {index:number;proxy:ImportProxy}
export interface ProxyPreview {proxy_pool_size:number;assignments:ProxyAssignment[];candidates:ImportProxy[]}
export interface ProxyTestResult {health_status:string;latency_ms:number|null;error?:string|null;ok:boolean}
export type ProxyRun = ProxyTestRun;
export interface ProxyRunState {active:boolean;starting:boolean;stopping:boolean;run:ProxyRun|null;dismiss():void;start(config:JsonObject,mode?:"selected"|"disable-failed"):Promise<ProxyTestRun>;stop():Promise<void>}
export interface CreatePolicyTemplate {id:string;name:string;description?:string|null;is_default?:boolean;group_ids:string[];policy?:AccountPolicy;options?:CreateAccountOptions;[key:string]:unknown}
export interface CreateDisguiseTemplate {id:string;name:string;is_default?:boolean;[key:string]:unknown}
export type PolicyTemplateList = ItemsResult<CreatePolicyTemplate> & {account_policy_visible?:boolean};
export interface OverwriteDetail {overwrite_allowed?:boolean;replace_mode?:string;existing?:{name?:string}|null}
export interface ImportPayloadConfig {entries:ImportEntry[];expiresAt:number;outboundProxyMode:string;outboundProxyId:string;ccTemplateId?:string|null;groupIds:string[];policy:AccountMutationPayload;options?:CreateAccountOptions;overwriteExisting?:boolean;replaceOutboundProxy?:boolean}
export interface SessionImportConfig {sessionKeys:string[];convertToSi:boolean;outboundProxyMode:string;outboundProxyId:string;assignedProxyIds?: (string|null|undefined)[];preferredProxyIds?: (string|null)[];excludeProxyIds?:(string|null)[];ccTemplateId?:string|null;groupIds:string[];namePrefix:string;policy:AccountMutationPayload;options?:CreateAccountOptions;inferenceBackend:string;overwriteExisting:boolean;replaceOutboundProxy:boolean}
export interface CreateAccountDependencies {
 Components:{
  Yk:ComponentType<{compact:boolean;run:ProxyRun;stopping:boolean;onStop():void}>;
  hx:ComponentType<{value:AccountPolicy;onChange(value:AccountPolicy):void;compact:boolean;backend:string;provider:string;vendorLimited:boolean}>;
  Pf:ComponentType<{authKind:string;provider:string;value:CreateAccountOptions;onChange(value:CreateAccountOptions):void}>;
 };
 Vk(config:{resumeLatest:boolean;onFinished(run:ProxyRun):void}):ProxyRunState;
 Jk(run:ProxyRun):string;s_():string;La:CreateAccountOptions;VB:CreateAccountOptions;Qr:AccountPolicy;
 wV(value:string):{authKind:string;inferenceBackend:string};Bk():boolean;
 H0(config:{authKind:string;provider:string;oauthMode:string}):{identity:string;action:string};
 tee(templates:CreatePolicyTemplate[]):CreatePolicyTemplate|null|undefined;
 fj(proxies:ImportProxy[],backend:string):ImportProxy[];
 Qp(value:number):number;e6(value:string):string[];QF(value:string):ParsedTokenEntries;ZF(value:string):ParsedTokenEntries;
 L0(value:ImportResult):ImportSummary;LZ(value:ImportResultItem):string;Iv(status:string):boolean;
 gT(value:ProxyPreview,backend:string):ProxyPreview;
 At:{confirm(message:ReactNode,options:{title:string;okLabel:string;danger:boolean}):Promise<boolean>};
 yV(value:{policy:AccountPolicy;maxSessions:number;groupIds:string[];policyTemplateId:string;policyVisible:boolean}):JsonObject;
 ree(current:{policy:AccountPolicy},template:CreatePolicyTemplate,groups:string[]):{policy:AccountPolicy;groupIds:string[];options:CreateAccountOptions;droppedGroupIds:string[]};
 gx(code:string):string;Fv(code:string,state:string):boolean;$0:string;Yh(template:string):string|null|undefined;
 Zm(error:unknown):void;TZ(value:ImportPayloadConfig):AccountTokenImportPayload;MZ(value:ImportPayloadConfig):AccountTokenImportPayload;F0(results:ImportResultItem[]):void;oT(value:SessionImportConfig):AccountSessionImportPayload;
 Ed(rules?:string):string|null;Tf(text:string):Promise<void>;xT(proxy:ImportProxy):boolean;fx(proxy:ImportProxy,backend:string):boolean;uee(proxy:ImportProxy):string;
 nee(id:string,templates:CreateDisguiseTemplate[]):boolean;c3(visible:boolean):{stepLabel:string;heading:string};iee:Record<number,string>;
 oee(status:string):string;lee(status:string):string;dee(proxy:ImportProxy):string;t6(provider:string,backend:string):{value:string;label:ReactNode}[];
 cee(value:string):string;hee(proxy:ImportProxy,count:number):string;CV(visible:boolean,template:CreatePolicyTemplate):AccountPolicy|null;
 see(templates:CreateDisguiseTemplate[]):string;gy(template:CreateDisguiseTemplate):string;aee:string[];df(status:string):string;Zj(status:string):string;
}
