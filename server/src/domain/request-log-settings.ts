/**
 * Request-log switches shared by the admin settings adapter and the data
 * plane.  Keeping this read at the store boundary means a saved console
 * change takes effect for the next request without a process restart.
 */
export const DEFAULT_REQUEST_LOG_CATEGORIES = Object.freeze({
  record_derived_requests: true,
  record_moderation_requests: true,
  record_message_requests: true,
});

export const REQUEST_LOG_DETAIL_MODES = ['basic', 'always', 'errors_only', 'errors_only_no_success', 'full'] as const;
export type RequestDetailMode = typeof REQUEST_LOG_DETAIL_MODES[number];
export const DEFAULT_REQUEST_LOG_DETAIL_MODE: RequestDetailMode = 'always';
export const REQUEST_LOG_RETENTION_KEY = 'request_log_retention_days';
export const DEFAULT_REQUEST_LOG_RETENTION_DAYS = 5;
export const MAX_REQUEST_LOG_RETENTION_DAYS = 3650;

export function parseRequestLogRetentionDays(value: unknown): number | null {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value.trim()))) return null;
  const days = Number(value);
  return Number.isInteger(days) && days >= 0 && days <= MAX_REQUEST_LOG_RETENTION_DAYS ? days : null;
}

export function readRequestLogRetentionDays(settings: readonly Record<string, unknown>[]): number {
  const saved = settings.find(row => row?.key === REQUEST_LOG_RETENTION_KEY && !row.deleted_at);
  return saved ? parseRequestLogRetentionDays(saved.value) ?? 0 : DEFAULT_REQUEST_LOG_RETENTION_DAYS;
}

export function isRequestDetailMode(value: unknown): value is RequestDetailMode {
  return typeof value === 'string' && (REQUEST_LOG_DETAIL_MODES as readonly string[]).includes(value);
}

/** Unset uses the product default; explicit modes are retained. A broken or
 * unreadable setting must never turn detailed content capture on implicitly. */
export async function readRequestDetailConfiguration(store: { collection(name: string): Promise<Array<Record<string, unknown>>> }) {
  try {
    const rows = await store.collection('settings');
    const saved = rows.find(row => row?.key === 'request_log_detail_mode');
    const valid = saved !== undefined && isRequestDetailMode(saved.value);
    const mode: RequestDetailMode = valid ? saved.value as RequestDetailMode : saved ? 'basic' : DEFAULT_REQUEST_LOG_DETAIL_MODE;
    const source = valid ? 'setting' : saved ? 'invalid' : 'default';
    return { mode, source, ...normalizeRequestLogCategories(rows.find(row => row?.key === 'request_log_categories')?.value) };
  } catch {
    return { mode: 'basic' as RequestDetailMode, source: 'unavailable', ...normalizeRequestLogCategories() };
  }
}

function bool(value: unknown, fallback = false) {
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

export function normalizeRequestLogCategories(value: unknown = {}) {
  const source = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  return {
    record_derived_requests: bool(source.record_derived_requests, DEFAULT_REQUEST_LOG_CATEGORIES.record_derived_requests),
    record_moderation_requests: bool(source.record_moderation_requests, DEFAULT_REQUEST_LOG_CATEGORIES.record_moderation_requests),
    record_message_requests: bool(source.record_message_requests, DEFAULT_REQUEST_LOG_CATEGORIES.record_message_requests),
    ...(source.updated_at ? { updated_at: source.updated_at } : {}),
  };
}

export async function readRequestLogCategories(store?: { collection?: (name: "settings") => Promise<Array<{ key?: string; value?: unknown } | null>> } | null) {
  try {
    const rows = await store?.collection?.("settings");
    const row = Array.isArray(rows) ? rows.find((item) => item?.key === "request_log_categories") : null;
    return normalizeRequestLogCategories(row?.value);
  } catch {
    return normalizeRequestLogCategories();
  }
}

export function categoryEnabled(categories: unknown, category: unknown) {
  const normalized = normalizeRequestLogCategories(categories);
  if (category === "derived") return normalized.record_derived_requests;
  if (category === "moderation") return normalized.record_moderation_requests;
  return normalized.record_message_requests;
}

