import type{ComponentType}from'react';
export interface LifecycleSummary{new_accounts:number;banned_accounts:number;token_error_accounts:number;avg_survival_ms:number|null;survival_sample_count:number;avg_first_rate_limit_ms:number|null;first_rate_limit_sample_count:number;avg_recovery_ms:number|null;recovery_sample_count:number;recovery_rate:number|null;rate_limited_accounts:number;recovered_accounts:number}
export interface LifecycleGroup extends LifecycleSummary{group_id:string|null;group_name:string}
export interface LifecycleResponse{from:string;to:string;as_of:string;partial?:boolean;recovery_partial?:boolean;tracking_started_at?:string|null;recovery_tracking_started_at?:string|null;overall:LifecycleSummary;groups:LifecycleGroup[]}
export interface LifecycleDependencies{Su:ComponentType<{id?:string|null;name?:string|null}>}
export interface ModelMapping{id:string;source_model_pattern:string;target_model:string;reasoning_effort:string;enabled:boolean}
export interface MappingToast{message:string;tone:string}
