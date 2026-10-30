import type {ProxyErrorSummary,ProxyErrorSummaryRow} from '../proxies/proxy-types.ts';
export interface ArchivedAccount {id:string;name:string;email?:string|null;owner_name?:string|null;created_at?:string|null;deleted_at?:string|null;last_used_at?:string|null;last_error?:string|null;provider?:string;auth_kind?:string;account_type?:string;health_status?:string}
export interface ArchivedPage {items:ArchivedAccount[];pagination:{total_rows:number;total_pages:number}}
export interface ProxyErrorRow {id:string;proxy_name?:string|null;proxy_host?:string|null;proxy_port?:number|null;created_at?:string|null;category:string;source:string;account_id?:string|null;account_name?:string|null;reason:string;trace_id?:string|null}
export interface ProxyHistorySummary extends ProxyErrorSummary {proxies:(ProxyErrorSummaryRow&{first_at?:string|null})[]}
export interface HistoryDependencies {u6:{value:string;label:string}[];nS(value:string):string;rx(value?:string|number|null):string;nx(value:Record<string,number>):[string,number][];hf:Record<string,string>;tx:Record<string,string>}
