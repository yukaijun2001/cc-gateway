/** Subscription quota cooldowns for OAuth accounts.
 *
 * A quota 429 carries Anthropic's unified rate-limit headers: the overall
 * status, the window that tripped it (representative claim such as
 * five_hour, seven_day or a model-scoped weekly window) and its reset time.
 * The gateway records that reset on the account so scheduling skips the
 * account until then, instead of sending every new request to it first. The
 * 10-minute usage refresh (claude_utilization) is read the same way, so an
 * account already at 100% is skipped before it returns another 429. */
type Row = Record<string, unknown>;
const object = (value: unknown): value is Row => value !== null && typeof value === 'object' && !Array.isArray(value);

// Longest real window is seven days; anything later is a parse error.
const MAX_COOLDOWN_MS = 8 * 24 * 3600_000;
const FAMILIES = ['fable', 'mythos', 'opus', 'sonnet', 'haiku'] as const;
export const NEAR_LIMIT_PERCENT = 90;

export interface CooldownMark { until: string; reason: string; scope: string | null }

/** Model family a model-scoped window applies to (claude-fable-5-2 -> fable). */
export function modelFamily(value: unknown): string | null {
  const text = String(value ?? '').toLowerCase();
  return FAMILIES.find(family => new RegExp(`(?:^|[^a-z])${family}(?:[^a-z]|$)`).test(text)) ?? null;
}

function header(headers: Headers, name: string) {
  const value = headers.get(name);
  return value == null ? null : value.trim();
}

function resetTime(value: string | null, now: number): number | null {
  if (!value) return null;
  const numeric = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
  const at = Number.isFinite(numeric) ? (numeric < 1e12 ? numeric * 1000 : numeric) : Date.parse(value);
  return Number.isFinite(at) && at > now && at - now <= MAX_COOLDOWN_MS ? at : null;
}

/** Cooldown implied by a 429 that carries rate-limit headers, or null. The
 * policy cooldown is used only when no reset time is given. */
export function rateLimitCooldown(headers: Headers, now = Date.now(), fallbackSeconds = 60): CooldownMark | null {
  const names = [...headers.keys()].map(name => name.toLowerCase());
  const retryAfter = header(headers, 'retry-after');
  if (!retryAfter && !names.some(name => name.startsWith('anthropic-ratelimit-'))) return null;
  let reason = 'rate_limit', at: number | null = null;
  if (header(headers, 'anthropic-ratelimit-unified-status') === 'rejected') {
    reason = header(headers, 'anthropic-ratelimit-unified-representative-claim') || 'unified';
    at = resetTime(header(headers, 'anthropic-ratelimit-unified-reset'), now);
  }
  if (at === null) {
    // Window-specific headers, e.g. anthropic-ratelimit-unified-7d-status.
    for (const name of names) {
      const window = /^anthropic-ratelimit-unified-(.+)-status$/.exec(name)?.[1];
      if (!window || /^(?:overage|fallback)/.test(window) || header(headers, name) !== 'rejected') continue;
      const candidate = resetTime(header(headers, `anthropic-ratelimit-unified-${window}-reset`), now);
      if (candidate !== null && (at === null || candidate > at)) { at = candidate; if (reason === 'rate_limit') reason = window; }
    }
  }
  if (at === null && retryAfter) {
    const seconds = Number(retryAfter);
    at = Number.isFinite(seconds) && seconds > 0 ? now + Math.min(seconds * 1000, MAX_COOLDOWN_MS) : resetTime(retryAfter, now);
  }
  if (at === null) at = now + Math.max(1, Number(fallbackSeconds) || 60) * 1000;
  return { until: new Date(at).toISOString(), reason, scope: modelFamily(reason) };
}

/** Merge a cooldown into the account row; an existing later cooldown wins. */
export function withCooldown(account: Row, mark: CooldownMark): Row {
  const later = (current: unknown) => !(typeof current === 'string' && Date.parse(current) >= Date.parse(mark.until));
  if (!mark.scope) {
    return later(account.cooldown_until) ? { ...account, cooldown_until: mark.until, cooldown_reason: mark.reason } : account;
  }
  const scoped = object(account.model_cooldowns) ? account.model_cooldowns : {};
  const current = object(scoped[mark.scope]) ? scoped[mark.scope] as Row : {};
  if (!later(current.until)) return account;
  const next: Row = { ...account, model_cooldowns: { ...scoped, [mark.scope]: { until: mark.until, reason: mark.reason } } };
  // The console's Fable availability reads these stats fields.
  if (mark.scope === 'fable' || mark.scope === 'mythos') {
    next.stats = { ...(object(account.stats) ? account.stats : {}), fable5_cooldown: true, fable5_cooldown_until: mark.until, fable5_cooldown_reason: mark.reason };
  }
  return next;
}

interface Window { percent: number; resetsAt: number | null; active: boolean }
// Same states the usage refresh treats as "this window does not apply"
// (claude-onboarding.ts officialFiveHourStatus).
const DISABLED_STATES = new Set(['disabled', 'inactive', 'unlimited', 'not_applicable', 'not_available', 'removed', 'cancelled', 'canceled']);
function windowOf(value: unknown, percentKey = 'utilization'): Window | null {
  if (!object(value)) return null;
  const percent = Number(value[percentKey] ?? value.percent);
  if (!Number.isFinite(percent)) return null;
  const resetsAt = typeof value.resets_at === 'string' ? Date.parse(value.resets_at) : NaN;
  const disabled = [value.is_active, value.enabled, value.active].includes(false)
    || [value.status, value.state, value.quota_status].some(state => DISABLED_STATES.has(String(state ?? '').trim().toLowerCase().replace(/[ -]+/g, '_')));
  return { percent, resetsAt: Number.isFinite(resetsAt) ? resetsAt : null, active: !disabled };
}

/** Usage windows from the last usage refresh that apply to this model. Some
 * accounts have only weekly limits: their five_hour window is ignored. */
function usageWindows(account: Row, model: unknown): Window[] {
  const quota = object(account.claude_utilization) ? account.claude_utilization : object(account.stats) && object(account.stats.claude_utilization) ? account.stats.claude_utilization : null;
  if (!quota) return [];
  const noFiveHour = object(account.official_quota_status) && account.official_quota_status.five_hour === 'disabled';
  const windows = [noFiveHour ? null : windowOf(quota.five_hour), windowOf(quota.seven_day)];
  const family = modelFamily(model);
  if (family) {
    const families = family === 'mythos' ? ['mythos', 'fable'] : family === 'fable' ? ['fable', 'mythos'] : [family];
    for (const name of families) windows.push(windowOf(quota[`seven_day_${name}`]));
    for (const limit of Array.isArray(quota.limits) ? quota.limits : []) {
      if (!object(limit) || limit.kind !== 'weekly_scoped' || !object(limit.scope) || !object(limit.scope.model)) continue;
      if (families.includes(String(limit.scope.model.display_name ?? '').trim().toLowerCase())) windows.push(windowOf(limit, 'percent'));
    }
  }
  return windows.filter((window): window is Window => window !== null && window.active);
}

/** Epoch ms until which this account must not serve this model, or null. */
export function accountCooldownUntil(account: Row, model: unknown, now = Date.now()): number | null {
  const times: number[] = [];
  const add = (value: unknown) => { const at = typeof value === 'string' ? Date.parse(value) : NaN; if (Number.isFinite(at) && at > now) times.push(at); };
  add(account.cooldown_until);
  const family = modelFamily(model);
  if (family && object(account.model_cooldowns)) {
    for (const name of family === 'fable' || family === 'mythos' ? ['fable', 'mythos'] : [family]) {
      const scoped = account.model_cooldowns[name];
      if (object(scoped)) add(scoped.until);
    }
  }
  for (const window of usageWindows(account, model)) if (window.percent >= 100 && window.resetsAt !== null) add(new Date(window.resetsAt).toISOString());
  return times.length ? Math.max(...times) : null;
}

/** Highest current utilization (percent) among this model's windows. */
export function accountUsagePressure(account: Row, model: unknown, now = Date.now()): number {
  return Math.max(0, ...usageWindows(account, model).filter(window => window.resetsAt === null || window.resetsAt > now).map(window => window.percent));
}
