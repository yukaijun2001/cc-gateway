import type { ComponentType, ReactNode } from 'react';
import type { JsonObject } from '../../api/resource-transport.ts';
import type { AccountModelUsageData, AccountUsageSummaryProps } from '../accounts/account-display-types.ts';
export interface VendorCreationCounts {self_created:number;children_created:number;total_created:number;unknown_current:number;parent_unknown:number}
export interface VendorPolicyManage {can_delegate:boolean;ceiling:string}
export interface VendorRecord {id:string;username:string;email?:string|null;status:string;vendor_role?:string;parent_vendor_id?:string|null;parent_vendor_name?:string|null;agent_id?:string|null;agent_name?:string|null;agent_member_count?:number;can_view_pool_accounts?:boolean;account_policy_access?:string|null;account_policy_delegate?:boolean;effective_account_policy_access?:string|null;policy_template_ids?:string[];cc_template_ids?:string[];group_ids?:string[];proxy_ids?:string[];account_count?:number;proxy_count?:number;created_at:string;creation_counts?:VendorCreationCounts|null;usage?:{today_cost?:string|number|null;cost_7d?:string|number|null;cost_30d?:string|number|null};model_usage?:AccountModelUsageData}
export interface VendorList {items?:VendorRecord[];creation_summary?:VendorCreationCounts|null;creation_history_unknown?:{owner_unknown:number;parent_unknown:number};account_policy_manage?:VendorPolicyManage|null;model_usage_generated_at?:string|null}
export interface VendorProxy {id:string;name:string;display_url?:string}
export interface VendorTemplate {id:string;name:string;is_default?:boolean;description?:string|null}
export interface VendorToast {message:string;tone:string}
export interface VendorQuery {q:string;role:string;page:number;pageSize:number;selected:string[]}
export interface VendorPageDependencies {
 Components:{ck:ComponentType<{counts?:VendorCreationCounts|null}>;dx:ComponentType<AccountUsageSummaryProps>;_f:ComponentType<{usage?:AccountModelUsageData;model:string;generatedAt?:string|null}>;yB:ComponentType; bB:ComponentType<{children?:ReactNode}>;_B:ComponentType<{children?:ReactNode}>;pbe:ComponentType<{toast:VendorToast|null;onClose():void}>};
 Nk(value:string):VendorQuery;qw():string;gbe():string[];v4:string;
 Yo(error:unknown,fallback:string):string;hbe(value?:string|null):string;Op:number;
 fbe(selected:string[],page:string[],checked:boolean):string[];mbe(selected:string[],page:string[]):boolean;
 OI(value:{actor:string;choice:string;delegate:boolean;vendorRole:string;manage:VendorPolicyManage|null}):JsonObject;
 yK(values:VendorRecord[],query:string,role:string):VendorRecord[];
 wK(values:VendorRecord[],page:number,size:number):{items:VendorRecord[];page:number;pageSize:number;total:number;totalPages:number};
 Ek(value:VendorQuery):string;gf:string[];sj:string[];vbe(filename:string,content:string):void;ij(values:string[]):string[];
 BV(values:(AccountModelUsageData|undefined)[]):AccountModelUsageData|null;
 ox:number;kk:number[];mK:Record<string,string>;bK(count:number):number;jK(ids:string[],id:string):string[];
 vA(id:string,query:string):string;_4(id:string,query:string):string;my(role?:string):string;vendorOwnershipLine(vendor:VendorRecord):string;
 Gw(value?:string|number|null):string;xbe(value:string):string;BB(value?:string|null):string|undefined;
 DI(value:{actor:string;hasParent:boolean;ceiling?:string;current?:string}):{value:string;label:ReactNode}[];
}
