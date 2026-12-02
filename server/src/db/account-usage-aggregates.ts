import type { PoolClient } from 'pg';
import type { UsageSummary } from '../domain/console-data-contracts.js';

export interface AccountUsageAggregateOptions {
  since: string | null; now: number; accountIds?: string[] | null; userId?: string | null;
}
export interface AccountUsageAggregate {
  rowCount: number; thirtyDayRowCount: number; recent60sCount: number; hasUsage: boolean; hasThirtyDayUsage: boolean;
  all: UsageSummary; today: UsageSummary; fiveHour: UsageSummary; sevenDay: UsageSummary;
  thirtyDay: UsageSummary; recent24h: UsageSummary; recent60s: UsageSummary;
  calendar7: UsageSummary; calendar30: UsageSummary;
  ok24h: number; limited24h: number;
  cacheCreditLoss: Record<'all' | 'today' | 'fiveHour' | 'sevenDay' | 'thirtyDay' | 'recent24h' | 'recent60s' | 'calendar7' | 'calendar30', number>;
  /** Sum of the explicit cost_official only (no fallback to spend), as the detail
   * cost windows show it. Differs from official_cost only for legacy rows whose
   * official amount is missing. */
  explicitOfficialCost: Record<'all' | 'today' | 'fiveHour' | 'sevenDay' | 'thirtyDay' | 'recent24h' | 'recent60s' | 'calendar7' | 'calendar30', number>;
}
export interface AccountUsageAggregates {
  capturedAt: number;
  accounts: Record<string, AccountUsageAggregate>;
  unassigned: AccountUsageAggregate;
  unassignedByUser: Record<string, AccountUsageAggregate>;
}

const summaryKeys = ['requests', 'tokens', 'input_tokens', 'output_tokens', 'cache_read', 'cache_write', 'cost', 'official_cost', 'weighted_multiplier', 'opus', 'fable'] as const;
const windows = ['all', 'today', 'fiveHour', 'sevenDay', 'thirtyDay', 'recent24h', 'recent60s', 'calendar7', 'calendar30'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const affectedExtras = ['created_at', 'createdAt', 'user_id', 'client_id', 'account_id', 'oauth_account_id', 'request_model', 'model', 'billed_model', 'input_tokens', 'output_tokens', 'total_tokens', 'request_count', 'cache_read', 'cache_write', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'cache_creation_1h_input_tokens', 'cost', 'cost_usd', 'cost_official', 'cost_official_usd', 'spend_usd', 'billing_multiplier', 'billing_evaluation_failed', 'status', 'status_code', 'response_status', 'statusCode'];
const stringIdentity = ['input_tokens', 'output_tokens', 'status_code'];

export function emptyAccountUsageAggregate(): AccountUsageAggregate {
  const blank = () => Object.fromEntries(summaryKeys.map(key => [key, 0])) as unknown as UsageSummary;
  const cacheCreditLoss = Object.fromEntries(windows.map(window => [window, 0])) as AccountUsageAggregate['cacheCreditLoss'];
  return { rowCount: 0, thirtyDayRowCount: 0, recent60sCount: 0, hasUsage: false, hasThirtyDayUsage: false, all: blank(), today: blank(), fiveHour: blank(), sevenDay: blank(), thirtyDay: blank(), recent24h: blank(), recent60s: blank(), calendar7: blank(), calendar30: blank(), ok24h: 0, limited24h: 0, cacheCreditLoss, explicitOfficialCost: { ...cacheCreditLoss } };
}

const rowColumns = `id, created_at, user_id, client_id, account_id, oauth_account_id, request_model, model, billed_model,
  input_tokens, output_tokens, total_tokens, request_count, cache_read_input_tokens, cache_creation_input_tokens,
  cache_creation_1h_input_tokens, cost_official_usd, spend_usd, billing_multiplier, billing_evaluation_failed,
  status_code, status, string_fields, extras`;

const moneyKeys = new Set(['cost', 'official_cost', 'opus', 'fable']);
const aggregateColumns: Record<typeof summaryKeys[number], string> = {
  requests: 'sum(requests)', tokens: 'sum(tokens)', input_tokens: 'sum(input_tokens)', output_tokens: 'sum(output_tokens)',
  cache_read: 'sum(cache_read)', cache_write: 'sum(cache_write)', cost: 'sum(cost_micros)', official_cost: 'sum(official_micros)',
  weighted_multiplier: 'sum(weighted_multiplier)', opus: 'sum(opus_micros)', fable: 'sum(fable_micros)',
};
const windowColumns = windows.flatMap((window, index) => summaryKeys.map(key => {
  const filter = index ? ` FILTER (WHERE created_at ${window === 'recent60s' ? '>' : '>='} ($6::timestamptz[])[${index + 1}])` : '';
  return `COALESCE(${aggregateColumns[key]}${filter}, 0) AS "${window}_${key}"`;
})).join(',\n');
const cacheCreditColumns = windows.map((window, index) => {
  const filter = index ? ` FILTER (WHERE created_at ${window === 'recent60s' ? '>' : '>='} ($6::timestamptz[])[${index + 1}])` : '';
  return `COALESCE(sum(cache_credit_micros)${filter}, 0) AS "${window}_cache_credit_micros"`;
}).join(',\n');

export async function readAccountUsageAggregates(client: PoolClient, options: AccountUsageAggregateOptions): Promise<AccountUsageAggregates | null> {
  if (!Number.isFinite(options.now) || options.since !== null && !Number.isFinite(Date.parse(options.since))) throw new TypeError('Invalid account usage window');
  if (options.accountIds?.some(id => !uuid.test(id)) || options.userId && !uuid.test(options.userId)) return null;
  const midnight = new Date(options.now); midnight.setHours(0, 0, 0, 0);
  const since = options.since === null ? null : new Date(options.since).toISOString();
  const boundaries = [null, midnight.getTime(), options.now - 5 * 3600000, options.now - 7 * 86400000,
    options.now - 30 * 86400000, options.now - 86400000, options.now - 60000,
    midnight.getTime() - 6 * 86400000, midnight.getTime() - 29 * 86400000];
  const parameters = [since, options.accountIds ?? null, options.userId ?? null, affectedExtras, stringIdentity,
    boundaries.map(value => value === null ? null : new Date(value).toISOString())];
  const scope = `($1::timestamptz IS NULL OR created_at >= $1::timestamptz OR extras ? 'created_at')
    AND ($2::uuid[] IS NULL OR account_id = ANY($2::uuid[]) OR oauth_account_id = ANY($2::uuid[])
      OR (extras ? 'account_id' AND extras->>'account_id' = ANY($2::text[]))
      OR (extras ? 'oauth_account_id' AND extras->>'oauth_account_id' = ANY($2::text[])))
    AND ($3::uuid IS NULL OR user_id = $3::uuid
      OR (extras ? 'user_id' AND extras->>'user_id' = $3::text))`;
  const result = await client.query(`WITH source AS NOT MATERIALIZED (
      SELECT 0 AS source_rank, ${rowColumns}, block_reason, error_message FROM request_logs WHERE ${scope}
      UNION ALL
      SELECT 1 AS source_rank, ${rowColumns}, NULL::text AS block_reason, NULL::text AS error_message FROM usage_records WHERE ${scope}
    ), checked AS MATERIALIZED (
      SELECT id, source_rank, created_at, user_id, client_id, COALESCE(account_id, oauth_account_id) AS bucket,
        COALESCE(NULLIF(request_model, ''), NULLIF(model, ''), '') AS normalized_model,
        input_tokens, output_tokens, total_tokens, request_count, cache_read_input_tokens, cache_creation_input_tokens,
        CASE WHEN spend_usd > 0 AND spend_usd <= 9007199254 THEN (spend_usd * 1000000)::bigint ELSE 0 END AS cost_micros,
        CASE WHEN cost_official_usd > 0 AND cost_official_usd <= 9007199254 THEN (cost_official_usd * 1000000)::bigint ELSE 0 END AS official_micros,
        CASE WHEN jsonb_typeof(extras->'cache_credit_loss') = 'number' THEN
          CASE WHEN abs((extras->>'cache_credit_loss')::numeric) <= 9007199254
            THEN ((extras->>'cache_credit_loss')::numeric * 1000000)::bigint ELSE 0 END ELSE 0 END AS cache_credit_micros,
        CASE WHEN billing_multiplier > 0 AND billing_multiplier <= 9007199254740991 AND cost_official_usd > 0 AND cost_official_usd <= 9007199254
          THEN cost_official_usd::double precision * billing_multiplier::double precision
          WHEN spend_usd > 0 AND spend_usd <= 9007199254 AND COALESCE(billing_multiplier, 0) <= 0 THEN spend_usd::double precision ELSE 0 END AS weighted_multiplier,
        CASE WHEN lower(btrim(COALESCE(status, ''))) = 'cancelled' OR lower(btrim(COALESCE(extras->>'stream_terminal_state', ''))) = 'client_cancelled'
          OR lower(btrim(COALESCE(extras->>'error_code', ''))) IN ('client_cancelled', 'client_disconnected')
          OR lower(btrim(COALESCE(block_reason, extras->>'block_reason', ''))) IN ('client_cancelled', 'client_disconnected')
          OR lower(btrim(COALESCE(error_message, extras->>'error_message', ''))) IN ('client_cancelled', 'client_disconnected') THEN 499 ELSE status_code END AS normalized_status,
        extras ?| $4::text[] OR string_fields && $5::text[]
        OR CASE WHEN NOT extras ? 'cache_credit_loss' OR extras->'cache_credit_loss' = 'null'::jsonb THEN false
          WHEN jsonb_typeof(extras->'cache_credit_loss') <> 'number' THEN true
          ELSE abs((extras->>'cache_credit_loss')::numeric) > 9007199254
            OR (extras->>'cache_credit_loss')::numeric * 1000000 <> trunc((extras->>'cache_credit_loss')::numeric * 1000000) END
        OR created_at IS NULL OR created_at < '0001-01-01'::timestamptz OR created_at >= '10000-01-01'::timestamptz
        OR COALESCE(request_model, model, '') LIKE '%|%'
        OR COALESCE(spend_usd::text, '') IN ('NaN', 'Infinity', '-Infinity')
        OR COALESCE(cost_official_usd::text, '') IN ('NaN', 'Infinity', '-Infinity')
        OR COALESCE(billing_multiplier::text, '') IN ('NaN', 'Infinity', '-Infinity')
        OR abs(COALESCE(spend_usd, 0)) > 9007199254 OR abs(COALESCE(cost_official_usd, 0)) > 9007199254
        OR abs(COALESCE(billing_multiplier, 0)) > 9007199254740991
        OR abs(COALESCE(input_tokens, 0)::numeric) > 9007199254740991 OR abs(COALESCE(output_tokens, 0)::numeric) > 9007199254740991
        OR abs(COALESCE(total_tokens, 0)::numeric) > 9007199254740991 OR abs(COALESCE(request_count, 1)::numeric) > 9007199254740991
        OR abs(COALESCE(cache_read_input_tokens, 0)::numeric) > 9007199254740991 OR abs(COALESCE(cache_creation_input_tokens, 0)::numeric) > 9007199254740991
        OR (NOT (COALESCE(spend_usd, 0) > 0 AND COALESCE(cost_official_usd, 0) > 0)
          AND NOT (COALESCE(input_tokens, 0) <= 0 AND COALESCE(output_tokens, 0) <= 0
            AND COALESCE(cache_read_input_tokens, 0) <= 0 AND COALESCE(cache_creation_input_tokens, 0) <= 0
            AND COALESCE(spend_usd, 0) <= 0 AND COALESCE(cost_official_usd, 0) <= 0)
          AND NOT (billing_evaluation_failed IS TRUE AND COALESCE(spend_usd, 0) <= 0 AND COALESCE(cost_official_usd, 0) <= 0))
        OR COALESCE(spend_usd, 0) * 1000000 <> trunc(COALESCE(spend_usd, 0) * 1000000)
        OR COALESCE(cost_official_usd, 0) * 1000000 <> trunc(COALESCE(cost_official_usd, 0) * 1000000) AS unsupported
      FROM source
    ), deduplicated AS MATERIALIZED (
      SELECT DISTINCT ON (user_id, client_id, bucket, normalized_model, date_trunc('milliseconds', created_at),
          input_tokens, output_tokens, COALESCE(cache_read_input_tokens, 0), COALESCE(cache_creation_input_tokens, 0))
        *
      FROM checked
      WHERE NOT EXISTS (SELECT 1 FROM checked WHERE unsupported)
      ORDER BY user_id, client_id, bucket, normalized_model, date_trunc('milliseconds', created_at),
        input_tokens, output_tokens, COALESCE(cache_read_input_tokens, 0), COALESCE(cache_creation_input_tokens, 0),
        source_rank, created_at DESC NULLS LAST, id DESC
    ), amounts AS NOT MATERIALIZED (
      SELECT bucket, CASE WHEN bucket IS NULL THEN user_id ELSE NULL::uuid END AS unassigned_user, created_at,
        COALESCE(request_count, 1) AS requests,
        COALESCE(total_tokens, COALESCE(input_tokens, 0) + COALESCE(output_tokens, 0) + COALESCE(cache_read_input_tokens, 0) + COALESCE(cache_creation_input_tokens, 0)) AS tokens,
        COALESCE(input_tokens, 0) AS input_tokens, COALESCE(output_tokens, 0) AS output_tokens,
        COALESCE(cache_read_input_tokens, 0) AS cache_read, COALESCE(cache_creation_input_tokens, 0) AS cache_write,
        cost_micros, official_micros, cache_credit_micros, COALESCE(weighted_multiplier, 0) AS weighted_multiplier,
        CASE WHEN normalized_model ILIKE '%opus%' THEN cost_micros ELSE 0 END AS opus_micros,
        CASE WHEN normalized_model ILIKE '%fable%' THEN cost_micros ELSE 0 END AS fable_micros,
        normalized_status
      FROM deduplicated
    ), grouped AS (
      SELECT bucket, unassigned_user, count(*) AS records, bool_or(cost_micros <> 0 OR requests <> 0) AS has_usage,
        count(*) FILTER (WHERE created_at >= ($6::timestamptz[])[5]) AS thirty_day_records,
        COALESCE(bool_or(cost_micros <> 0 OR requests <> 0) FILTER (WHERE created_at >= ($6::timestamptz[])[5]), false) AS has_thirty_day_usage,
        count(*) FILTER (WHERE created_at > ($6::timestamptz[])[7]) AS recent_count,
        count(*) FILTER (WHERE created_at >= ($6::timestamptz[])[6] AND normalized_status >= 200 AND normalized_status < 400) AS ok,
        count(*) FILTER (WHERE created_at >= ($6::timestamptz[])[6] AND normalized_status = 429) AS limited,
        ${windowColumns}, ${cacheCreditColumns}
      FROM amounts GROUP BY bucket, unassigned_user
    ) SELECT (SELECT EXISTS (SELECT 1 FROM checked WHERE unsupported)) AS unsupported,
      COALESCE(jsonb_agg(to_jsonb(grouped)), '[]'::jsonb) AS buckets FROM grouped`, parameters);
  const row = result.rows[0] as { unsupported: boolean; buckets: Array<Record<string, unknown>> } | undefined;
  if (!row || row.unsupported) return null;
  const aggregate: AccountUsageAggregates = { capturedAt: options.now, accounts: {}, unassigned: emptyAccountUsageAggregate(), unassignedByUser: {} };
  for (const bucket of row.buckets) {
    const account = String(bucket.bucket ?? ''), user = String(bucket.unassigned_user ?? '');
    const destination = account ? aggregate.accounts[account] ??= emptyAccountUsageAggregate() : aggregate.unassignedByUser[user] ??= emptyAccountUsageAggregate();
    for (const window of windows) {
      const summary = Object.fromEntries(summaryKeys.map(key => [key, Number(bucket[`${window}_${key}`]) / (moneyKeys.has(key) ? 1000000 : 1)])) as unknown as UsageSummary;
      if (Object.values(summary).some(value => !Number.isFinite(value))) return null;
      if (summaryKeys.some(key => key !== 'weighted_multiplier' && Math.abs(Number(bucket[`${window}_${key}`])) > Number.MAX_SAFE_INTEGER)) return null;
      destination[window] = summary;
      const cacheCreditMicros = Number(bucket[`${window}_cache_credit_micros`]);
      if (!Number.isSafeInteger(cacheCreditMicros)) return null;
      destination.cacheCreditLoss[window] = cacheCreditMicros / 1000000;
      // official_micros only counts cost_official_usd > 0, and rows that would need the
      // spend fallback are unsupported here, so both official sums coincide.
      destination.explicitOfficialCost[window] = summary.official_cost;
    }
    destination.rowCount = Number(bucket.records); destination.hasUsage = bucket.has_usage === true;
    destination.thirtyDayRowCount = Number(bucket.thirty_day_records);
    destination.hasThirtyDayUsage = bucket.has_thirty_day_usage === true;
    destination.recent60sCount = Number(bucket.recent_count);
    destination.ok24h = Number(bucket.ok); destination.limited24h = Number(bucket.limited);
  }
  for (const bucket of Object.values(aggregate.unassignedByUser)) {
    aggregate.unassigned.rowCount += bucket.rowCount; aggregate.unassigned.ok24h += bucket.ok24h; aggregate.unassigned.limited24h += bucket.limited24h;
    aggregate.unassigned.thirtyDayRowCount += bucket.thirtyDayRowCount;
    aggregate.unassigned.recent60sCount += bucket.recent60sCount; aggregate.unassigned.hasUsage ||= bucket.hasUsage;
    aggregate.unassigned.hasThirtyDayUsage ||= bucket.hasThirtyDayUsage;
    for (const window of windows) {
      for (const key of summaryKeys) aggregate.unassigned[window][key] += bucket[window][key];
      aggregate.unassigned.cacheCreditLoss[window] += bucket.cacheCreditLoss[window];
      aggregate.unassigned.explicitOfficialCost[window] += bucket.explicitOfficialCost[window];
    }
  }
  return aggregate;
}
