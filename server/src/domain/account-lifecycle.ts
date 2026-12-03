/** Lifecycle reporting DTOs retain legacy timestamp/status aliases. */
export interface LifecycleAccount {
  id?: unknown; group_ids?: unknown; group_id?: unknown; created_at?: unknown; createdAt?: unknown;
  token_error_at?: unknown; credential_error_at?: unknown; status?: unknown; health_status?: unknown;
  error_code?: unknown; error_message?: unknown; last_error?: unknown; updated_at?: unknown;
  deleted_at?: unknown; archived_at?: unknown; banned_at?: unknown; disabled_at?: unknown;
}
export interface LifecycleLog {
  account_id?: unknown; oauth_account_id?: unknown; created_at?: unknown; createdAt?: unknown;
  timestamp?: unknown; status_code?: unknown; response_status?: unknown; statusCode?: unknown; status?: unknown;
}
export interface LifecycleGroup { id?: unknown; name?: unknown }
export interface LifecycleLogSummary {
  earliestLogAt: number | null;
  byAccount: Record<string, { firstRateLimitAt: number; firstRecoveredAt: number | null }>;
}
interface ObservedRequest { at: number; status: number; success: boolean }
interface ObservedAccount { account: LifecycleAccount; rows: ObservedRequest[]; precomputed?: { firstRateLimitAt: number; firstRecoveredAt: number | null } | null }
export interface LifecycleSummary {
  new_accounts: number; banned_accounts: number; token_error_accounts: number;
  avg_survival_ms: number | null; survival_sample_count: number;
  avg_first_rate_limit_ms: number | null; first_rate_limit_sample_count: number;
  avg_recovery_ms: number | null; recovery_sample_count: number;
  recovery_rate: number | null; rate_limited_accounts: number; recovered_accounts: number;
}
interface GroupBucket { group_id: unknown; group_name: unknown; items: ObservedAccount[] }
export interface LifecycleInput { accounts?: LifecycleAccount[]; logs?: LifecycleLog[]; logSummary?: LifecycleLogSummary | null; groups?: LifecycleGroup[]; from?: unknown; to?: unknown; now?: number }

const DAY = 24 * 60 * 60 * 1000;

function timestamp(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = value instanceof Date ? value.getTime() : Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

function average(values: number[]) {
  const samples = values.filter((value) => Number.isFinite(value) && value >= 0);
  if (!samples.length) return { value: null, samples: 0 };
  return {
    value: samples.reduce((total, value) => total + value, 0) / samples.length,
    samples: samples.length,
  };
}

function accountGroup(account: LifecycleAccount, groups: LifecycleGroup[]) {
  const explicit = Array.isArray(account?.group_ids)
    ? account.group_ids.find(Boolean)
    : account?.group_id;
  const group = groups.find((item) => String(item.id) === String(explicit));
  return {
    group_id: explicit ? String(explicit) : null,
    group_name: group?.name || (explicit ? String(explicit) : "共享"),
  };
}

function accountLogs(account: LifecycleAccount, logs: LifecycleLog[]) {
  const id = String(account.id);
  return logs
    .filter((row) => String(row.account_id || row.oauth_account_id || "") === id)
    .map((row) => ({
      at: timestamp(row.created_at || row.createdAt || row.timestamp),
      status: Number(row.status_code ?? row.response_status ?? row.statusCode ?? (row.status === "success" ? 200 : 0)),
      success: row.status === "success",
    }))
    .filter((row): row is ObservedRequest => row.at !== null)
    .sort((left, right) => left.at - right.at);
}

function isRateLimit(row: ObservedRequest) {
  return row.status === 429;
}

function isRecovered(row: ObservedRequest) {
  return row.success || (row.status >= 200 && row.status < 400);
}

function tokenErrorAt(account: LifecycleAccount) {
  const explicit = timestamp(account?.token_error_at || account?.credential_error_at);
  if (explicit !== null) return explicit;
  const label = `${account?.health_status || ""} ${account?.error_code || ""} ${account?.error_message || ""} ${account?.last_error || ""}`.toLowerCase();
  if (account?.status === "token_error" || account?.health_status === "token_error" ||
      /token_error|invalid_token|invalid_grant|refresh token/.test(label)) {
    return timestamp(account.updated_at || account.deleted_at || account.archived_at);
  }
  return null;
}

function bannedAt(account: LifecycleAccount) {
  const label = `${account?.status || ""} ${account?.health_status || ""} ${account?.error_code || ""} ${account?.error_message || ""} ${account?.last_error || ""}`.toLowerCase();
  const explicitlyBanned = account?.status === "banned" || account?.health_status === "banned";
  const tokenError = account?.status === "token_error" || account?.health_status === "token_error" ||
    /token_error|invalid_token|invalid_grant|refresh token/.test(label);
  if (tokenError && !explicitlyBanned) return null;
  if (!explicitlyBanned && !/banned|ban_|consumer terms|privacy policy acceptance required/.test(label)) return null;
  return timestamp(account.banned_at || account.disabled_at || account.deleted_at || account.archived_at || account.updated_at);
}

function terminalAt(account: LifecycleAccount) {
  return timestamp(account.deleted_at || account.archived_at) ?? null;
}

function emptySummary(): LifecycleSummary {
  return {
    new_accounts: 0,
    banned_accounts: 0,
    token_error_accounts: 0,
    avg_survival_ms: null,
    survival_sample_count: 0,
    avg_first_rate_limit_ms: null,
    first_rate_limit_sample_count: 0,
    avg_recovery_ms: null,
    recovery_sample_count: 0,
    recovery_rate: null,
    rate_limited_accounts: 0,
    recovered_accounts: 0,
  };
}

function summarizeAccounts(items: ObservedAccount[], from: number, to: number) {
  const summary = emptySummary();
  const survival = [];
  const firstLimits = [];
  const recoveries = [];
  for (const { account, rows, precomputed } of items) {
    const created = timestamp(account.created_at || account.createdAt);
    if (created !== null && created >= from && created <= to) summary.new_accounts += 1;
    const banned = bannedAt(account);
    if (banned !== null && banned >= from && banned <= to) summary.banned_accounts += 1;
    const tokenError = tokenErrorAt(account);
    if (tokenError !== null && tokenError >= from && tokenError <= to) summary.token_error_accounts += 1;
    const ended = terminalAt(account);
    if (created !== null && ended !== null && ended >= from && ended <= to && ended >= created) {
      survival.push(ended - created);
    }
    if (precomputed !== undefined) {
      if (precomputed && created !== null && precomputed.firstRateLimitAt >= created) {
        summary.rate_limited_accounts += 1;
        firstLimits.push(precomputed.firstRateLimitAt - created);
        if (precomputed.firstRecoveredAt !== null) {
          summary.recovered_accounts += 1;
          recoveries.push(precomputed.firstRecoveredAt - precomputed.firstRateLimitAt);
        }
      }
    } else {
      const firstLimited = rows.find((row) => isRateLimit(row) && row.at >= from && row.at <= to);
      if (firstLimited && created !== null && firstLimited.at >= created) {
        summary.rate_limited_accounts += 1;
        firstLimits.push(firstLimited.at - created);
        const recovered = rows.find((row) => row.at > firstLimited.at && row.at <= to && isRecovered(row));
        if (recovered) {
          summary.recovered_accounts += 1;
          recoveries.push(recovered.at - firstLimited.at);
        }
      }
    }
  }
  const avgSurvival = average(survival);
  summary.avg_survival_ms = avgSurvival.value;
  summary.survival_sample_count = avgSurvival.samples;
  const avgFirst = average(firstLimits);
  summary.avg_first_rate_limit_ms = avgFirst.value;
  summary.first_rate_limit_sample_count = avgFirst.samples;
  const avgRecovery = average(recoveries);
  summary.avg_recovery_ms = avgRecovery.value;
  summary.recovery_sample_count = avgRecovery.samples;
  summary.recovery_rate = summary.rate_limited_accounts > 0
    ? summary.recovered_accounts / summary.rate_limited_accounts
    : null;
  return summary;
}

function summarize(accounts: LifecycleAccount[], logs: LifecycleLog[], groups: LifecycleGroup[], from: number, to: number, logSummary?: LifecycleLogSummary | null) {
  const buckets = new Map<string, GroupBucket>();
  for (const group of groups) {
    const key = group.id === undefined || group.id === null ? "__shared__" : String(group.id);
    buckets.set(key, {
      group_id: group.id ?? null,
      group_name: group.name || "共享",
      items: [],
    });
  }
  for (const account of accounts) {
    const info = accountGroup(account, groups);
    const key = info.group_id || "__shared__";
    if (!buckets.has(key)) {
      buckets.set(key, { ...info, items: [] });
    }
    buckets.get(key)!.items.push(
      logSummary
        ? { account, rows: [], precomputed: logSummary.byAccount[String(account.id)] ?? null }
        : { account, rows: accountLogs(account, logs) },
    );
  }

  const allItems = [...buckets.values()].flatMap((bucket) => bucket.items);
  const overall = summarizeAccounts(allItems, from, to);
  const groupRows = [...buckets.values()].map((bucket) => ({
    group_id: bucket.group_id,
    group_name: bucket.group_name,
    ...summarizeAccounts(bucket.items, from, to),
  }));
  return { summary: overall, groups: groupRows };
}

export function accountLifecycleView({ accounts = [], logs = [], logSummary = null, groups = [], from, to, now = Date.now() }: LifecycleInput = {}) {
  const end = timestamp(to) ?? now;
  const start = timestamp(from) ?? end - 7 * DAY;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
    const error = Object.assign(new Error("from must be earlier than to"), { code: "invalid_time_range", status: 400 });
    throw error;
  }
  const result = summarize(accounts, logs, groups, start, end, logSummary);
  const allCreated = accounts
    .map((account) => timestamp(account.created_at || account.createdAt))
    .filter((value) => value !== null);
  const trackingStartedAt = allCreated.length ? new Date(Math.min(...allCreated)).toISOString() : null;
  let recoveryStartedAt: string | null;
  if (logSummary) {
    recoveryStartedAt = logSummary.earliestLogAt !== null ? new Date(logSummary.earliestLogAt).toISOString() : null;
  } else {
    const allLogs = logs
      .map((row) => timestamp(row.created_at || row.createdAt || row.timestamp))
      .filter((value) => value !== null);
    recoveryStartedAt = allLogs.length ? new Date(Math.min(...allLogs)).toISOString() : null;
  }
  return {
    from: new Date(start).toISOString(),
    to: new Date(end).toISOString(),
    as_of: new Date(now).toISOString(),
    partial: Boolean(trackingStartedAt && Date.parse(trackingStartedAt) > start),
    recovery_partial: Boolean(recoveryStartedAt && Date.parse(recoveryStartedAt) > start),
    tracking_started_at: trackingStartedAt,
    recovery_tracking_started_at: recoveryStartedAt,
    overall: result.summary,
    groups: result.groups,
  };
}
