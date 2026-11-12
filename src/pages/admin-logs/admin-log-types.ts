import type { ReactNode } from 'react';
import type { LogCursor, RequestLog, StreamDiagnostics } from '../request-log-types.ts';
export type { LogCursor };
export interface AdminLogFilter {search:string;user_email:string;client_name:string;oauth_account_name:string;group_id:string;model:string;status:string;block_source:string;streaming:string;block_reason:string[];since:string;until:string}
export interface AdminStreamDiagnostics extends StreamDiagnostics {terminal_state?:unknown;last_upstream_event_ms?:unknown;transport?:unknown}
export interface AdminRequestLog extends RequestLog {id:string;oauth_account_name?:string|null;selected_group_id?:string|null;selected_group_name?:string|null;selected_group_color?:string|null;is_root?:boolean|null;response_source?:string;detail_capture?:{mode?:string|null;state?:string;truncated_fields?:string[];upstream_response_received?:boolean};request_family_in?:string|null;request_family_out?:string|null;shape_profile_in?:string|null;shape_profile_out?:string|null;operation_id?:string|null;parent_trace_id?:string|null;root_trace_id?:string|null;session_key?:string|null;shape_reason?:unknown;stream_diagnostics?:AdminStreamDiagnostics|null;block_source?:string|null;request_headers_in?:unknown;request_headers_out?:unknown;request_body?:unknown;request_body_out?:unknown;response_headers?:unknown;response_body?:unknown;moderation_decisions:Array<{cache_hit?:boolean;[key:string]:unknown}>;moderation_requests:unknown[];moderation_observability_error?:unknown}
export interface AdminRequestLogsResult {logs?:AdminRequestLog[];items?:AdminRequestLog[];cursor?:LogCursor|null}
export interface AdminLogsDependencies {At:{confirm(message:string,options?:{danger?:boolean}):Promise<boolean>;alert(message:string):Promise<void>};Tf(value:string):Promise<void>}
export interface DetailLoggingConfiguration {mode:string;source:string;record_message_requests:boolean;record_derived_requests:boolean}
export interface AdminRequestLog {detail_logging_config?:DetailLoggingConfiguration}
export interface LogSectionProps {title?:ReactNode;open?:boolean;onToggle():void;action?:ReactNode;children?:ReactNode}
export interface LogFieldProps {label?:ReactNode;children?:ReactNode;wide?:boolean}
