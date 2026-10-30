import type {JsonValue} from '../../api/resource-transport.ts';
export interface Campaign {
 id:string;name:string;type:string;status:string;start_at?:string|null;end_at?:string|null;max_uses?:number|null;
 current_uses:number;invite_required:boolean;code_prefix?:string|null;codes_per_user:number;bind_window?:string|null;
 inviter_rewards?:JsonValue;invitee_rewards?:JsonValue;
}
export interface CampaignDraft {
 name:string;type:string;status:string;start_at:string;end_at:string;max_uses:number;invite_required:boolean;
 code_prefix:string;codes_per_user:number;bind_window:string;inviter_rewards_text:string;invitee_rewards_text:string;
}
export interface CampaignStats {total_codes:number;total_uses:number;total_rewards_issued:number;top_inviters:{user:string;count:number}[]}
export interface CampaignToastValue {message:string;tone:string}
