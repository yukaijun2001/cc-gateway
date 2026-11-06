import type { InboundModerationConfig, RequestLogCategories, SmtpConfig, SmtpTestResult } from '../pages/system/system-control-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';
export interface SettingRecord<Value = JsonValue> { key: string; value: Value; updated_at?: string | null; [field: string]: unknown }

/** Settings endpoints; caller-owned DTO/query serialization is preserved. */
export function createSettingsApi({ requestJson }: ResourceTransport) {
  return {
    listConsoleIdentifier: (signal?: AbortSignal) => signal ? requestJson<{value:string}>("/admin/settings/console-identifier", { signal }) : requestJson<{value:string}>("/admin/settings/console-identifier"),
    list: () => requestJson<SettingRecord[]>("/admin/settings"),
    setValue: (id1: ResourceSegment, body: JsonObject) => requestJson<SettingRecord>(`/admin/settings/${id1}`, { method: 'PUT', body: JSON.stringify(body) }),
    listSmtp: () => requestJson<SmtpConfig>("/admin/settings/smtp"),
    setSmtp: (body: JsonObject) => requestJson<SmtpConfig>("/admin/settings/smtp", { method: 'PUT', body: JSON.stringify(body) }),
    createSmtpTest: (body: JsonObject) => requestJson<SmtpTestResult>("/admin/settings/smtp/test", { method: 'POST', body: JSON.stringify(body) }),
    listInboundModeration: () => requestJson<InboundModerationConfig>("/admin/settings/inbound-moderation"),
    setInboundModeration: (body: JsonObject | Pick<InboundModerationConfig, "enabled"|"api_base_url"|"model"|"endpoint"|"policy_mode"|"contextual_relaxation_enabled"|"category_rules"> & {api_key:string;clear_api_key:boolean}) => requestJson<InboundModerationConfig>("/admin/settings/inbound-moderation", { method: 'PUT', body: JSON.stringify(body) }),
    listRequestLogCategories: () => requestJson<RequestLogCategories>("/admin/settings/request-log-categories"),
    setRequestLogCategories: (body: JsonObject) => requestJson<RequestLogCategories>("/admin/settings/request-log-categories", { method: 'PUT', body: JSON.stringify(body) }),
    setConsoleIdentifier: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/console_identifier", { method: 'PUT', body: JSON.stringify(body) }),
    setCnyToUsdRate: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/cny_to_usd_rate", { method: 'PUT', body: JSON.stringify(body) }),
    setRequestLogDetailMode: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/request_log_detail_mode", { method: 'PUT', body: JSON.stringify(body) }),
    setRequestLogRetentionDays: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/request_log_retention_days", { method: 'PUT', body: JSON.stringify(body) }),
    setUsageRefreshEnabled: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/usage_refresh_enabled", { method: 'PUT', body: JSON.stringify(body) }),
    setUsageRefreshIntervalMinutes: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/usage_refresh_interval_minutes", { method: 'PUT', body: JSON.stringify(body) }),
    setNetworkErrorSameAccountRetries: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/network_error_same_account_retries", { method: 'PUT', body: JSON.stringify(body) }),
    setNetworkErrorAfterSameAccountPolicy: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/network_error_after_same_account_policy", { method: 'PUT', body: JSON.stringify(body) }),
    setNetworkErrorMaxRetries: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/network_error_max_retries", { method: 'PUT', body: JSON.stringify(body) }),
    setNetworkErrorHeaderTimeoutSeconds: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/network_error_header_timeout_seconds", { method: 'PUT', body: JSON.stringify(body) }),
    setSelectionDetachedFallbackEnabled: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/selection_detached_fallback_enabled", { method: 'PUT', body: JSON.stringify(body) }),
    setSelectionDetachedFallbackAttempts: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/selection_detached_fallback_attempts", { method: 'PUT', body: JSON.stringify(body) }),
    setNetworkErrorFirstTokenTimeoutSeconds: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/network_error_first_token_timeout_seconds", { method: 'PUT', body: JSON.stringify(body) }),
    setMessagesMissingStreamPolicy: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/messages_missing_stream_policy", { method: 'PUT', body: JSON.stringify(body) }),
    setForceCacheTtl5mAll: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/force_cache_ttl_5m_all", { method: 'PUT', body: JSON.stringify(body) }),
    setServerWebSearchSideQueryNormalizeEnabled: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/server_web_search_side_query_normalize_enabled", { method: 'PUT', body: JSON.stringify(body) }),
    setServerWebSearchSideQueryModel: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/server_web_search_side_query_model", { method: 'PUT', body: JSON.stringify(body) }),
    setAuthEnabledMethods: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/auth_enabled_methods", { method: 'PUT', body: JSON.stringify(body) }),
    setPrebillUsd: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/prebill_usd", { method: 'PUT', body: JSON.stringify(body) }),
    setClientQuota5hLimitPercent: (body: JsonObject) => requestJson<SettingRecord<string>>("/admin/settings/client_quota_5h_limit_percent", { method: 'PUT', body: JSON.stringify(body) }),
  };
}
