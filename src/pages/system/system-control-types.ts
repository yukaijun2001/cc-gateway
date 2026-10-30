export interface ModerationCategoryRule {action:string;threshold:number|null}
export interface InboundModerationConfig {enabled:boolean;api_base_url:string;model:string;endpoint:string;has_api_key:boolean;api_key_mask:string|null;policy_mode:string;contextual_relaxation_enabled:boolean;category_rules:Record<string,ModerationCategoryRule>;updated_at:string|null;gateway_reload_notified?:boolean}
export interface RequestLogCategories {record_derived_requests:boolean;record_moderation_requests:boolean;record_message_requests:boolean;updated_at:string|null;gateway_reload_notified?:boolean}
export interface FreezeRule {id:string;name:string;match:string;cooldownMinutes:number;enabled:boolean}
export interface SmtpConfig {host?:string;port?:number;secure?:boolean;username?:string;from?:string;from_name?:string;credentials_readable?:boolean;password_configured?:boolean;configured?:boolean}
export interface SmtpTestResult {ok:boolean;error?:string;status?:string}
