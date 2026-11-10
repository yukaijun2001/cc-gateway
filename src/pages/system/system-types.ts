import type { ReactNode, ComponentType } from 'react';
import type { LicenseStatus, LicenseConfiguration } from '../../api/license.ts';
import type { JsonValue } from '../../api/resource-transport.ts';
export interface LicenseLease {status?: string;instance_id?: string;customer_id?: string;issued_at?: string|null;expires_at?: string|null;max_users?: number|null;max_accounts?: number|null;[field:string]: unknown}
export interface SystemLicenseStatus extends LicenseStatus {machineRequestCode?:string;licenseFile?:string;licenseServerUrl?:string;limits?:{users?:number|null;accounts?:number|null;maxUsers?:number;maxAccounts?:number;max_users?:number;max_accounts?:number};gatewayReload?:{ok?:boolean;required?:boolean;applied?:boolean;detail?:{license?:{modelPricing?:SystemPricingReport}}};lastRenewedAt?:string|null;timestamp?:string|null;access?:{allowed?:boolean;blocked?:boolean;reason?:string};enforcement?:string;overage?:{users?:boolean;accounts?:boolean};lease?:LicenseLease|null;renewal_warning?:unknown;warning?:unknown;lastRefreshError?:{at?:string;[key:string]:unknown}|null;signature_present?:boolean;capabilities?:{can_refresh?:boolean};machineFingerprint?:string;applicationId?:string;keyId?:string;signature?:string}
export interface ValidatedLicenseConfiguration extends LicenseConfiguration {public_key:string;issuer:string;audience:string;server_url:string;timeout_ms:number;clock_skew_sec:number;source:'environment'|'database';api_key:string;api_key_configured:boolean;credentials_readable:boolean;verifier_configured:boolean;locked:boolean;warnings:string[];updated_at?:string|null}
export interface LicenseDraft {public_key:string;issuer:string;audience:string;server_url:string;api_key:string;clear_api_key:boolean;timeout_ms:string;clock_skew_sec:string}
export type LicenseFieldTuple = ['public_key'|'issuer'|'audience'|'server_url'|'api_key'|'timeout_ms'|'clock_skew_sec',string,string,number?,number?];
export interface SystemRuntimeInfo {version?:string;nodeVersion?:string;uptimeSec?:number;startedAt?:string|null;builtAt?:string|null;deployedAt?:string|null;deployment?:string|null;commit?:string|null;[field:string]:unknown}
export interface SystemComponents {generated_at?:string|null;components:Array<{key?:string;name?:string;label?:string;status?:string;version?:string;latency_ms?:number;detail?:string|null;error?:string|null;metrics?:Record<string, number|string|null>;[field:string]:unknown}>;[field:string]:unknown}
export interface ReloadReport {ok?:boolean;error?:string|null;message?:string|null;mode?:string|null;elapsed_ms?:number|null;pool_transition?:string|null;[field:string]:unknown}
export interface ReloadResult {at:string;report:ReloadReport}
export interface SystemToast {kind?:string;message?:string;tone?:'ok'|'err'|'warn'|'info';[field:string]:unknown}
export type { SettingRecord } from '../../api/settings.ts';
export interface PaymentField {key:string;label:string;type?:string;value?:JsonValue;[field:string]:unknown}
export interface SystemComponentsMap { [key:string]: ReactNode }
export interface SystemField {
 key: string; label: string; type?: string; placeholder?: string; className?: string; hint?: string; defaultValue?: string; options?: Array<{value:string;label:string}>;
}
export interface SystemPricingReport {revision?:string|number|null;status?:string;lastSyncedAt?:string|null;lastError?:string|null}
export interface ToastPort {onToast(toast:SystemToast):void}
export interface SystemPageDependencies {
 Components: {
  kne: ComponentType<{open:boolean;onClose():void;revision:string|number|null}>;
  vp: ComponentType<{label:string;tone?:string;value?:ReactNode;sub?:ReactNode}>;
  Bne: ComponentType<ToastPort>; _ne:ComponentType<ToastPort>; yne:ComponentType<Record<string, never>>; wne:ComponentType<ToastPort>; jne:ComponentType<ToastPort>; twoFactor: ComponentType<ToastPort>;
  $h:ComponentType<ToastPort & {fields:SystemField[]}>;
 };
 AB(value:SystemLicenseStatus):string;
 AP(value:unknown):string;
 Ane():SystemField[];
 DP(value:unknown):string[];
 EP:Record<string,string>; Ene:Record<string,string>;
 Fne(value:string):number|null;
 Gne(value:SystemComponents['components'][number]):string|null;
 Hne(value:SystemLicenseStatus|null):string;
 IP(value:SystemLicenseStatus|null):SystemPricingReport|null;
 Ine(value:string):number|null;
 L6:number; M6:number; NP:boolean; Nne:number[];
 LP(value:SystemLicenseStatus,field:'users'|'accounts'):boolean;
 Lne:SystemField[]; Mne:SystemField[]; Pne:SystemField[]; Rne:SystemField[]; Tne:SystemField[];
 OP(value:unknown):string;
 PP(value:unknown,fallback:boolean):string;
 R6(value:SystemLicenseStatus):string;
 SP:Record<string,string>; TB:number;
 TP(value:unknown):string;
 Tf(value:string):Promise<void>;
 Une(value:unknown):string;
 Zv:boolean; a1:number;
 c1(value:unknown):string;
 cS:string;
 cu(value:unknown,fallback:boolean):boolean;
 dS:string; eB:boolean;
 fS(value:unknown):string;
 fp:string;
 fs(value:string|number|null|undefined):string|number;
 gp:string; hp:string; i1:number; kP:Record<string,string>; l1:string;
 mS(value:unknown):string;
 mp:string; o1:number; oS:string[]; ou:string; pp:string; s1:boolean; sf:string; uS:number;
 vx(value:SystemLicenseStatus,field:'users'|'accounts'):number|null;
 xp:string;
 zne(value:unknown):string;
 $ne(value:number|undefined):string;
}
