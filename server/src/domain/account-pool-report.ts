import type { AccountUsageAggregate, AccountUsageAggregates } from '../db/account-usage-aggregates.js';
import type { ConsoleRecord, UsageSummary } from './console-data-contracts.js';
import { accountConsoleView, accountListDto } from './console-data.js';
import { publicOAuthAccount } from './schema.js';

const number = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;

export function emptyUsageSummary(): UsageSummary {
  return { requests: 0, tokens: 0, input_tokens: 0, output_tokens: 0, cache_read: 0, cache_write: 0, cost: 0, official_cost: 0, weighted_multiplier: 0, opus: 0, fable: 0 };
}

function sumUsage(values: UsageSummary[]): UsageSummary {
  const result = emptyUsageSummary();
  for (const value of values) for (const key of Object.keys(result) as (keyof UsageSummary)[]) result[key] += value[key];
  return result;
}

export function accountWindowReport(aggregate?: AccountUsageAggregate): Record<string, number> {
  const result: Record<string, number> = {};
  for (const [name, summary] of [['5h', aggregate?.fiveHour], ['7d', aggregate?.sevenDay], ['30d', aggregate?.thirtyDay]] as const) {
    result[`req_${name}`] = summary?.requests ?? 0;
    result[`tokens_${name}`] = summary?.tokens ?? 0;
    result[`cost_${name}`] = summary?.cost ?? 0;
  }
  return result;
}

export function accountDetailCostWindows(aggregate: AccountUsageAggregate): Record<string, number> {
  const result = accountWindowReport(aggregate);
  for (const [name, window] of [['5h', 'fiveHour'], ['7d', 'sevenDay'], ['30d', 'thirtyDay']] as const) {
    result[`cost_official_${name}`] = aggregate.explicitOfficialCost[window];
    result[`cache_credit_loss_${name}`] = aggregate.cacheCreditLoss[window];
  }
  return result;
}

/** Detail totals include all history; the existing model panel covers 30 days. */
export function accountDetailModelUsage(report: AccountUsageAggregates, id: string) {
  const aggregate = report.accounts[id];
  return aggregatedModelUsage({ ...report, accounts: aggregate ? {
    [id]: { ...aggregate, all: aggregate.thirtyDay, hasUsage: aggregate.hasThirtyDayUsage },
  } : {} }, [id]);
}

export function aggregatedAccountView(account: ConsoleRecord, aggregate: AccountUsageAggregate | undefined, templates: ConsoleRecord[]) {
  const view = accountConsoleView(publicOAuthAccount(account) as ConsoleRecord, [], templates);
  view.usage_windows = accountWindowReport(aggregate);
  if (!aggregate?.rowCount) return view;
  view.req_24h = aggregate.recent24h.requests;
  view.ok_24h = aggregate.ok24h;
  view.limited_24h = aggregate.limited24h;
  Object.assign(view.stats, { daily_req: aggregate.today.requests, daily_tok: aggregate.today.tokens, daily_cost: aggregate.today.cost,
    tpm: aggregate.recent60s.tokens, rpm: aggregate.recent60sCount });
  return view;
}

export function aggregatedAccountDto(view: ConsoleRecord, account: ConsoleRecord, aggregate: AccountUsageAggregate | undefined, groups: ConsoleRecord[], templates: ConsoleRecord[]) {
  const dto = accountListDto(view, account, { groups, templates });
  const totals = aggregate?.all ?? emptyUsageSummary();
  return { ...dto, total_requests: String(Math.max(0, Math.trunc(totals.requests))), total_tokens: String(Math.max(0, Math.trunc(totals.tokens))), total_cost: totals.cost.toFixed(4) };
}

export function aggregatedTodaySummary(aggregates: (AccountUsageAggregate | undefined)[], generatedAt: number) {
  const selected = aggregates.filter((value): value is AccountUsageAggregate => value !== undefined);
  const today = sumUsage(selected.map(value => value.today));
  const input = today.input_tokens + today.cache_read + today.cache_write;
  const rate = input ? today.cache_read / input : null;
  return { total_cost: today.cost, total_cost_7d: sumUsage(selected.map(value => value.calendar7)).cost,
    total_cost_30d: sumUsage(selected.map(value => value.calendar30)).cost,
    avg_multiplier: today.official_cost > 0 ? today.weighted_multiplier / today.official_cost : today.requests ? 1 : null,
    request_count: today.requests, cache_hit_rate_upstream: rate, cache_hit_rate_client: rate,
    upstream_cache_read: today.cache_read, upstream_cache_write: today.cache_write,
    client_cache_read: today.cache_read, client_cache_write: today.cache_write,
    generated_at: new Date(generatedAt).toISOString() };
}

export function aggregatedModelUsage(report: AccountUsageAggregates, ids: string[]) {
  const view = (aggregate?: AccountUsageAggregate) => {
    const summary = aggregate?.all ?? emptyUsageSummary();
    const windows: Record<string, { opus: number; fable: number }> = {};
    for (const [name, value] of [['today', aggregate?.today], ['five_hour', aggregate?.fiveHour], ['seven_day', aggregate?.sevenDay], ['thirty_day', aggregate?.thirtyDay]] as const) {
      windows[name] = { opus: value?.opus ?? 0, fable: value?.fable ?? 0 };
    }
    return { opus_cost: summary.opus, fable_cost: summary.fable, cost: summary.cost, opus: summary.opus, fable: summary.fable, ...windows };
  };
  const accounts = Object.fromEntries(ids.map(id => [id, view(report.accounts[id])]));
  const values = ids.map(id => report.accounts[id]).filter((value): value is AccountUsageAggregate => !!value);
  const combined = values.length ? { ...values[0]! } : undefined;
  if (combined) for (const key of ['all', 'today', 'fiveHour', 'sevenDay', 'thirtyDay'] as const) combined[key] = sumUsage(values.map(value => value[key]));
  const hasUsage = values.some(value => value.hasUsage);
  return { accounts, summary: hasUsage ? view(combined) : null, generated_at: hasUsage ? new Date(report.capturedAt).toISOString() : null };
}

export function accountPoolSummary(views: ConsoleRecord[], dailyCost: number) {
  const stats = (view: ConsoleRecord) => view.stats as ConsoleRecord;
  return { total_rows: views.length,
    available_accounts: views.filter(view => view.status === 'active' && !stats(view).cooldown && !['unhealthy', 'revoked', 'identity_verification_required'].includes(String(view.health_status))).length,
    cooldown_accounts: views.filter(view => stats(view).cooldown).length, daily_cost: dailyCost,
    rpm: views.reduce((sum, view) => sum + number(stats(view).rpm), 0),
    concurrent: views.reduce((sum, view) => sum + number(stats(view).concurrent), 0) };
}
