/**
 * Scalar settings contract.
 *
 * The shipped console reads these keys as plain strings/booleans and renders
 * them directly (`/admin/system`). A persisted object value therefore crashes
 * the page (`Minified React error #31`) and poisons billing, which parses
 * `cny_to_usd_rate` as a decimal. Object-valued rows were never produced by the
 * UI: they come from probes that PUT an empty body to a key path.
 *
 * Reads normalize an object/array/null back to the documented default (detail
 * capture falls back to basic); writes to a known scalar key reject non-scalar
 * values so the state cannot regress.
 */

import { DEFAULT_REQUEST_LOG_DETAIL_MODE, DEFAULT_REQUEST_LOG_RETENTION_DAYS, REQUEST_LOG_RETENTION_KEY, parseRequestLogRetentionDays } from './request-log-settings.js';

/** Defaults match the constants in the shipped system component. */
export const SCALAR_SETTING_DEFAULTS = Object.freeze({
  cny_to_usd_rate: "1.0",
  prebill_usd: "0.025",
  client_quota_5h_limit_percent: "100",
  request_log_detail_mode: DEFAULT_REQUEST_LOG_DETAIL_MODE,
  [REQUEST_LOG_RETENTION_KEY]: String(DEFAULT_REQUEST_LOG_RETENTION_DAYS),
  usage_refresh_enabled: "true",
  usage_refresh_interval_minutes: "10",
  network_error_max_retries: "1",
  network_error_same_account_retries: "1",
  network_error_after_same_account_policy: "switch_account",
  network_error_first_token_timeout_seconds: "120",
  network_error_header_timeout_seconds: "900",
  messages_missing_stream_policy: "passthrough",
  force_cache_ttl_5m_all: "false",
  server_web_search_side_query_normalize_enabled: "false",
  server_web_search_side_query_model: "claude-haiku-4-5-20251001",
  selection_detached_fallback_enabled: "true",
  selection_detached_fallback_attempts: "1",
  auth_enabled_methods: JSON.stringify(["magic_code"]),
  console_identifier: "",
  outbound_proxy_max_accounts_per_proxy: "0",
});

export const SCALAR_SETTING_KEYS = Object.freeze(Object.keys(SCALAR_SETTING_DEFAULTS));

const SCALAR_KEYS = new Set(SCALAR_SETTING_KEYS);

export function isScalarSetting(key: unknown): key is keyof typeof SCALAR_SETTING_DEFAULTS {
  return typeof key === "string" && SCALAR_KEYS.has(key);
}

/**
 * True when `value` can be rendered/persisted as a scalar setting value.
 * Arrays and objects are rejected; `null`/`undefined` count as "unset".
 */
export function isScalarSettingValue(value: unknown) {
  return value === null || value === undefined || typeof value !== "object";
}

/**
 * Value for one settings row, with an object/array/null repair.
 * Unknown keys are returned untouched so structured settings (kafka,
 * moderation, replica summaries) keep working.
 */
export function normalizeSettingValue(key: unknown, value: unknown): unknown {
  if (!isScalarSetting(key)) return value;
  if (key === REQUEST_LOG_RETENTION_KEY) return String(parseRequestLogRetentionDays(value) ?? 0);
  if (key === 'request_log_detail_mode' && (value == null || typeof value === 'object')) return 'basic';
  if (value === null || value === undefined) return SCALAR_SETTING_DEFAULTS[key];
  if (typeof value !== "object") return value;
  return SCALAR_SETTING_DEFAULTS[key];
}

/** Copy of a settings row whose value satisfies the scalar contract. */
export function normalizeSettingRow(row: unknown): unknown {
  // Narrow only for access: arbitrary extension values retain their original shape.
  const item = row as { key?: unknown; value?: unknown };
  if (!row || typeof row !== "object" || typeof item.key !== "string") return row;
  const value = normalizeSettingValue(item.key, item.value);
  return value === item.value ? row : { ...row, value };
}
