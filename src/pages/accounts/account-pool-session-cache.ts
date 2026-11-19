import { consoleApi } from '../../api/client.ts';
import type { AccountListResponse, AccountTodaySummary } from './page-types.ts';

const cacheKey = 'cc.accounts.preview.v1';
const lifetime = 60_000;
const maxCharacters = 256 * 1024; // Conservative UTF-16 bound: at most 512KiB.
interface SavedPage { scope: string; query: string; capturedAt: number; list: AccountListResponse; today?: AccountTodaySummary }
const record = (value: unknown): Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
function fields(value: unknown, names: readonly string[]): Record<string, unknown> {
  const source = record(value), result: Record<string, unknown> = {};
  for (const name of names) {
    const item = source[name];
    if (item === null || typeof item === 'boolean' || typeof item === 'number' && Number.isFinite(item) || typeof item === 'string' && item.length <= 8192) result[name] = item;
  }
  return result;
}
function numbers(value: unknown, names: readonly string[]): Record<string, number> {
  return Object.fromEntries(Object.entries(fields(value, names)).filter((pair): pair is [string, number] => typeof pair[1] === 'number' && Number.isFinite(pair[1])));
}
const metadata = ['report_generated_at', 'report_stale', 'report_refreshing'] as const;
const statsFields = ['rpm', 'tpm', 'concurrent', 'daily_cost', 'daily_req', 'daily_tok', 'active_sessions', 'cooldown', 'cooldown_until', 'cooldown_remaining_seconds', 'cooldown_reason', 'fable5_available', 'fable5_cooldown', 'fable5_cooldown_until', 'fable5_cooldown_remaining_seconds', 'fable5_cooldown_reason', 'claude_utilization_updated_at', 'openai_codex_usage_updated_at', 'errors'] as const;
const windowFields = ['utilization', 'used_percent', 'resets_at', 'is_active', 'extra_usage_enabled'] as const;
function utilization(value: unknown): Record<string, unknown> | null {
  if (value === null || value === undefined) return null;
  const source = record(value), result: Record<string, unknown> = fields(source, ['updated_at']);
  for (const name of ['five_hour', 'seven_day', 'seven_day_sonnet', 'seven_day_opus', 'seven_day_fable', 'seven_day_opus_5', 'seven_day_fable_5']) {
    if (Object.hasOwn(source, name)) result[name] = source[name] === null ? null : fields(source[name], windowFields);
  }
  if (Array.isArray(source.limits)) result.limits = source.limits.slice(0, 30).map(value => {
    const limit = record(value), model = record(record(limit.scope).model);
    return { ...fields(limit, ['kind', 'percent', 'resets_at', 'is_active']), scope: { model: fields(model, ['display_name']) } };
  });
  if (source.extra_usage) result.extra_usage = fields(source.extra_usage, ['is_enabled']);
  return result;
}
function displayAccount(value: unknown): Record<string, unknown> {
  const source = record(value), sourceStats = record(source.stats);
  const account = fields(source, ['id', 'name', 'email', 'provider', 'auth_kind', 'inference_backend', 'status', 'health_status', 'can_manage', 'owner_user_id', 'group_ids', 'group_id', 'created_at', 'last_used_at', 'disabled_at', 'req_24h', 'ok_24h', 'limited_24h', 'account_type', 'last_error', 'proxy_block_reason', 'recovery_state', 'next_recovery_at', 'recovery_attempts', 'oauth_credential_kind']);
  if (Array.isArray(source.group_ids)) account.group_ids = source.group_ids.filter(id => typeof id === 'string').slice(0, 100);
  account.stats = { ...fields(sourceStats, statsFields),
    disguise: fields(sourceStats.disguise, ['learned', 'tools_count']),
    claude_utilization: utilization(sourceStats.claude_utilization), openai_codex_usage: utilization(sourceStats.openai_codex_usage),
    official_quota_status: sourceStats.official_quota_status === null ? null : fields(sourceStats.official_quota_status, ['five_hour', 'checked_at', 'source']),
  };
  if (source.subscription_info) account.subscription_info = fields(source.subscription_info, ['plan', 'seat_tier', 'fable_access', 'extra_usage_enabled']);
  if (source.usage_windows) account.usage_windows = numbers(source.usage_windows, ['5h', '7d', '30d'].flatMap(window => ['req', 'tokens', 'cost_official', 'cost', 'cache_credit_loss'].map(prefix => `${prefix}_${window}`)));
  // Deliberately omit policy limits, options, tokens, proxy credentials and
  // runtime machine codes. Cached rows can only be opened as a read-only preview.
  return account;
}
function modelUsage(value: unknown, ids: string[]): Record<string, unknown> | undefined {
  if (!value) return undefined;
  const source = record(value), sourceAccounts = record(source.accounts);
  const amounts = (entry: unknown) => Object.fromEntries(['today', 'five_hour', 'seven_day', 'thirty_day'].map(window => [window, numbers(record(entry)[window], ['opus', 'fable'])]));
  return { ...fields(source, [...metadata, 'generated_at']),
    accounts: Object.fromEntries(ids.filter(id => Object.hasOwn(sourceAccounts, id)).map(id => [id, amounts(sourceAccounts[id])])),
    summary: source.summary ? amounts(source.summary) : null,
  };
}
function displayList(value: AccountListResponse): AccountListResponse {
  const accounts = (value.accounts ?? []).slice(0, 100).map(displayAccount), ids = accounts.map(account => String(account.id));
  // This display-only boundary intentionally leaves policy fields absent.
  return { ...fields(value, metadata), accounts, summary: value.summary ? numbers(value.summary, ['rpm', 'daily_cost', 'concurrent', 'available_accounts', 'cooldown_accounts', 'total_rows']) : null,
    pagination: value.pagination ? numbers(value.pagination, ['page', 'page_size', 'total_rows', 'total_pages', 'from', 'to']) : undefined,
    account_policy_visible: value.account_policy_visible, model_usage: modelUsage(value.model_usage, ids),
  } as unknown as AccountListResponse;
}
function displayToday(value: AccountTodaySummary): AccountTodaySummary {
  return { ...numbers(value, ['total_cost', 'total_cost_7d', 'total_cost_30d', 'avg_multiplier', 'cache_hit_rate_upstream', 'cache_hit_rate_client']), ...fields(value, metadata) };
}
function storage(): Storage | null { try { return globalThis.sessionStorage ?? null; } catch { return null; } }
export function clearAccountPoolSessionCache(): void { try { storage()?.removeItem(cacheKey); } catch { /* Storage unavailable. */ } }
consoleApi.subscribeInvalidation(clearAccountPoolSessionCache);
export function readAccountPoolSessionCache(scope: string, query?: string, now = Date.now()): SavedPage | null {
  try {
    const raw = storage()?.getItem(cacheKey);
    if (!raw || raw.length > maxCharacters) { if (raw) clearAccountPoolSessionCache(); return null; }
    const value = JSON.parse(raw) as SavedPage;
    if (typeof value.capturedAt !== 'number' || now - value.capturedAt < 0 || now - value.capturedAt > lifetime) { clearAccountPoolSessionCache(); return null; }
    if (value.scope !== scope || query !== undefined && value.query !== query || typeof value.query !== 'string' || !Array.isArray(value.list?.accounts) || value.list.accounts.length > 100) return null;
    if (value.list.accounts.some(account => typeof account.id !== 'string' || typeof account.name !== 'string' || !account.stats)) { clearAccountPoolSessionCache(); return null; }
    return { ...value, list: displayList(value.list), today: value.today ? displayToday(value.today) : undefined };
  } catch { clearAccountPoolSessionCache(); return null; }
}
export function writeAccountPoolSessionCache(scope: string, query: string, list: AccountListResponse, today?: AccountTodaySummary, now = Date.now()): void {
  if ((list.accounts?.length ?? 0) > 100) { clearAccountPoolSessionCache(); return; }
  try {
    const value: SavedPage = { scope, query, capturedAt: now, list: displayList(list), ...(today ? { today: displayToday(today) } : {}) };
    const encoded = JSON.stringify(value);
    if (encoded.length > maxCharacters) { clearAccountPoolSessionCache(); return; }
    storage()?.setItem(cacheKey, encoded);
  } catch { clearAccountPoolSessionCache(); }
}
