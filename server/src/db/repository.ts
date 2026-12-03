import { extractRequestDetail, withoutRequestDetail } from '../domain/request-detail.js';
import { preserveClearedFailureUsage } from '../domain/account-failure-history.js';
import { REQUEST_LOG_RETENTION_KEY, readRequestLogRetentionDays } from '../domain/request-log-settings.js';
import { isDeepStrictEqual } from 'node:util';
import { ENTITIES, CREDENTIAL_FIELDS, UUID_RE } from './entities.js';
import type { PoolClient } from 'pg';
import type { Entity } from './entities.js';

export interface DomainRow { id: string; [key: string]: unknown }
export interface DomainState { schema_version: number; created_at: string; updated_at: string; [key: string]: unknown }
interface NumericFormat { sign: string; integer_width: number; fraction_width: number; exponent: string; before: string; after: string }
interface DatabaseRow extends DomainRow { extras: Record<string, unknown>; field_names: string[]; string_fields: string[]; numeric_formats?: Record<string, NumericFormat> }

const quote = (name: string) => `"${name}"`; // Names come exclusively from the static registry.
const has = (row: DomainRow, name: string) => Object.hasOwn(row, name) && row[name] !== undefined;
const numeric = (type: string) => type === 'bigint' || type.startsWith('numeric');
const canonicalUuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
const canonicalLinks = (value: unknown): value is string[] => Array.isArray(value) && value.every(canonicalUuid) && new Set(value).size === value.length;
function canonicalValue(value: unknown, type: string): boolean {
  if (value === undefined || value === null || type === 'jsonb') return true;
  if (type === 'text') return typeof value === 'string';
  if (type === 'boolean') return typeof value === 'boolean';
  if (type === 'uuid') return canonicalUuid(value);
  if (type === 'timestamptz') {
    if (typeof value !== 'string') return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString() === value;
  }
  if (type === 'bigint') {
    if (typeof value === 'number') return Number.isSafeInteger(value);
    if (typeof value !== 'string' || !/^[+-]?\d+$/.test(value)) return false;
    const integer = BigInt(value);
    return integer >= -9223372036854775808n && integer <= 9223372036854775807n;
  }
  if (type.startsWith('numeric')) return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string' && numericFormat(value) !== undefined;
  return true;
}
export function entityFor(name: string): Entity {
  const entity = ENTITIES[name];
  if (!entity) throw Object.assign(new Error(`Unknown collection: ${name}`), { code: 'unknown_collection' });
  return entity;
}
function toDb(value: unknown, type: string): unknown {
  if (value === undefined || value === null) return null;
  if (type === 'jsonb') return JSON.stringify(value);
  if (type === 'timestamptz') {
    const date = new Date(value as string | number);
    if (!Number.isFinite(date.getTime())) throw Object.assign(new Error('Invalid persisted timestamp'), { code: 'invalid_record' });
    return date.toISOString();
  }
  return value;
}
function numericFormat(value: string): NumericFormat | undefined {
  const match = value.match(/^(\s*)([+-]?)(\d*)(\.?)(\d*)([eE][+-]?\d+)?(\s*)$/);
  if (!match || !`${match[3]}${match[5]}`) return undefined;
  return { sign: match[2]!, integer_width: match[3]!.length, fraction_width: match[4] ? match[5]!.length : -1, exponent: match[6] || '', before: match[1]!, after: match[7]! };
}
function formattedNumeric(value: string, format?: NumericFormat): string {
  if (!format) return value;
  const match = value.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) return value;
  const digits = `${match[2]}${match[3] || ''}`;
  const position = match[2]!.length - Number(format.exponent.slice(1) || 0);
  let integer = position <= 0 ? '0' : position >= digits.length ? digits + '0'.repeat(position - digits.length) : digits.slice(0, position);
  let fraction = position <= 0 ? '0'.repeat(-position) + digits : position >= digits.length ? '' : digits.slice(position);
  integer = integer.replace(/^0+(?=\d)/, '');
  if (!format.integer_width && integer === '0') integer = '';
  integer = integer.padStart(format.integer_width, '0');
  const width = Math.max(0, format.fraction_width);
  // Unconstrained numeric is exact. Never silently truncate if representation
  // metadata and a manually edited SQL value disagree.
  if (/[^0]/.test(fraction.slice(width))) return value;
  fraction = fraction.slice(0, width).padEnd(width, '0');
  return `${format.before}${format.sign || match[1]}${integer}${format.fraction_width < 0 ? '' : `.${fraction}`}${format.exponent}${format.after}`;
}
function fromDb(value: unknown, type: string, isString: boolean, format?: NumericFormat): unknown {
  if (value === null || value === undefined) return value;
  if (type === 'timestamptz') return new Date(value as string).toISOString();
  if (numeric(type)) return isString ? formattedNumeric(String(value), format) : Number(value);
  return value;
}
function decode(row: DatabaseRow, entity: Entity): DomainRow {
  const result: DomainRow = { ...row.extras, id: row.id };
  const present = new Set(row.field_names || []), strings = new Set(row.string_fields || []);
  for (const [name, type] of Object.entries(entity.columns)) if (!Object.hasOwn(row.extras, name) && (present.has(name) || row[name] !== null)) result[name] = fromDb(row[name], type, strings.has(name), row.numeric_formats?.[name]);
  return result;
}
function encode(row: DomainRow, entity: Entity, ordinal: number): Record<string, unknown> {
  if (!UUID_RE.test(row.id)) throw Object.assign(new Error('Business record id must be a UUID v4'), { code: 'invalid_record' });
  // Generic legacy resource endpoints can hold noncanonical JSON values. Do
  // not let PostgreSQL silently coerce them ("false" -> false, null -> [], or
  // an offset date -> UTC). Only such exceptional fields use extras; their SQL
  // column is NULL, so the business value is never duplicated.
  const columns = Object.entries(entity.columns).filter(([name, type]) => canonicalValue(row[name], type));
  const columnNames = new Set(columns.map(([name]) => name));
  const arrays = Object.keys(entity.arrays || {}).filter(name => canonicalLinks(row[name]));
  const credentials = entity.credentials ? CREDENTIAL_FIELDS.filter(name => canonicalValue(row[name], 'text')) : [];
  const excluded = new Set(['id', ...columnNames, ...arrays, ...credentials]);
  return {
    id: row.id,
    ...Object.fromEntries(Object.entries(entity.columns).map(([name, type]) => [name, columnNames.has(name) ? toDb(row[name], type) : null])),
    field_names: [...columnNames, ...arrays].filter(name => has(row, name)),
    string_fields: columns.filter(([name,type]) => numeric(type) && typeof row[name] === 'string').map(([name])=> name),
    // Formatting only (scale/sign/exponent), not a second copy of the amount.
    numeric_formats: JSON.stringify(Object.fromEntries(columns
      .filter(([name, type]) => numeric(type) && typeof row[name] === 'string')
      .map(([name]) => [name, numericFormat(row[name] as string)])
      .filter(([, format]) => format !== undefined))),
    ordinal,
    extras: JSON.stringify(Object.fromEntries(Object.entries(row).filter(([name]) => !excluded.has(name)))),
  };
}

export async function readCollection(client: PoolClient, name: string, id: string | null = null, includeCredentials = true): Promise<DomainRow[]> {
  const entity = entityFor(name);
  if (id !== null && !UUID_RE.test(id)) return [];
  const result = await client.query(`SELECT * FROM ${quote(entity.table)}${id === null ? '' : ' WHERE id = $1'} ORDER BY ordinal, id`, id === null ? [] : [id]);
  const rows = result.rows.map((row: DatabaseRow) => decode(row, entity));
  const byId = new Map(rows.map(row=>[row.id,row]));
  for (const [field, [table, , targetCol]] of Object.entries(entity.arrays || {})) {
    for (let i=0;i<rows.length;i++) if (!Object.hasOwn(result.rows[i].extras, field) && result.rows[i].field_names.includes(field)) rows[i]![field] = [];
    const links = await client.query(`SELECT parent_id, ${quote(targetCol)} FROM ${quote(table)}${id === null ? '' : ' WHERE parent_id = $1'} ORDER BY ordinal`, id === null ? [] : [id]);
    for (const link of links.rows) {
      const row = byId.get(link.parent_id);
      if (row) ((row[field] ||= []) as string[]).push(link[targetCol]);
    }
  }
  if (entity.credentials && includeCredentials) {
    const credentials = await client.query(`SELECT * FROM oauth_credentials${id === null ? '' : ' WHERE account_id = $1'}`, id === null ? [] : [id]);
    for (const credential of credentials.rows) {
      const row = byId.get(credential.account_id);
      if (row) for (const field of CREDENTIAL_FIELDS) if (credential.field_names.includes(field)) row[field] = credential[field];
    }
  }
  return rows;
}

export async function readAccountPage(client: PoolClient, orderedIds: string[], offset: number, limit: number): Promise<DomainRow[]> {
  const entity = entityFor('oauthAccounts');
  const result = await client.query(`SELECT a.* FROM unnest($1::uuid[]) WITH ORDINALITY AS selected(id, position)
    JOIN oauth_accounts a ON a.id = selected.id ORDER BY selected.position LIMIT $2 OFFSET $3`, [orderedIds, limit, offset]);
  const rows = result.rows.map((row: DatabaseRow) => decode(row, entity));
  const byId = new Map(rows.map(row => [row.id, row]));
  const storedById = new Map(result.rows.map((row: DatabaseRow) => [row.id, row]));
  const ids = rows.map(row => row.id);
  for (const row of rows) if (!Object.hasOwn(row, 'group_ids') && storedById.get(row.id)?.field_names.includes('group_ids')) row.group_ids = [];
  const links = await client.query('SELECT parent_id, group_id FROM oauth_account_groups WHERE parent_id = ANY($1::uuid[]) ORDER BY ordinal', [ids]);
  for (const link of links.rows) {
    const row = byId.get(link.parent_id);
    if (row) ((row.group_ids ||= []) as string[]).push(link.group_id);
  }
  return rows;
}

/** Paginate the public key directory in SQL; no credentials or usage history
 * are loaded merely to decide which hundred rows are visible. */
export async function readClientPage(client: PoolClient, options: { ownerId: string | null; includeDeleted: boolean; page: number; limit: number }) {
  const owner = `(CASE WHEN extras ? 'owner_user_id' THEN (jsonb_typeof(extras->'owner_user_id') = 'string' AND extras->>'owner_user_id' = $1) ELSE owner_user_id::text = $1 END)`;
  // Exceptional old JSON values keep the same JavaScript truthiness semantics
  // as the unpaged domain endpoint, rather than being silently coerced by SQL.
  const deleted = `(CASE WHEN extras ? 'deleted_at' THEN extras->'deleted_at' NOT IN ('null'::jsonb, 'false'::jsonb, '0'::jsonb, '\"\"'::jsonb) ELSE deleted_at IS NOT NULL END)`;
  const where = `WHERE ($1::text IS NULL OR ${owner}) AND ($2::boolean OR NOT ${deleted})`;
  const parameters = [options.ownerId, options.includeDeleted];
  const count = await client.query(`SELECT count(*)::integer AS total FROM api_keys ${where}`, parameters);
  const total = count.rows[0].total as number;
  const page = Math.min(options.page, Math.max(1, Math.ceil(total / options.limit)));
  const result = await client.query(`SELECT * FROM api_keys ${where} ORDER BY ordinal, id LIMIT $3 OFFSET $4`, [...parameters, options.limit, (page - 1) * options.limit]);
  return { items: result.rows.map((row: DatabaseRow) => decode(row, entityFor('clients'))), total, page, limit: options.limit };
}

export async function readClientUsage(client: PoolClient, ids: string[]) {
  const read = async (name: 'usage' | 'logs') => {
    const entity = entityFor(name);
    const result = await client.query(`SELECT * FROM ${quote(entity.table)} WHERE client_id = ANY($1::uuid[]) OR extras->>'client_id' = ANY($1::text[]) ORDER BY ordinal, id`, [ids]);
    return result.rows.map((row: DatabaseRow) => decode(row, entity));
  };
  return { usage: await read('usage'), logs: await read('logs') };
}

export interface HistoryQuery {
  since?: string | number | Date | null;
  until?: string | number | Date | null;
  userId?: string | null;
  clientId?: string | null;
  accountIds?: string[] | null;
  unassignedUserId?: string | null;
  filters?: RequestLogFilters | null;
  limit?: number | null;
  cursorAt?: string | null;
  cursorId?: string | null;
}

/** Filters are applied by SQL before LIMIT so a page of mixed statuses cannot
 * hide later matching rows. Text matches the displayed fallback identities. */
export interface RequestLogFilters {
  excludeIds?: string[];
  exactModel?: string | null;
  q?: string | null;
  userEmail?: string | null;
  clientName?: string | null;
  accountName?: string | null;
  groupId?: string | null;
  model?: string | null;
  traceId?: string | null;
  responseStatus?: string | null;
  status?: string | null;
  blockSource?: string | null;
  streaming?: boolean | null;
  blockReasons?: string[] | null;
}

function historyStatuses(alias = '') {
  const p = alias ? `${alias}.` : '';
  const legacy = ['response_status', 'status_code', 'statusCode'].map(field =>
    `CASE WHEN btrim(${p}extras->>'${field}') ~ '^[1-9][0-9]{2}$' THEN btrim(${p}extras->>'${field}')::integer END`);
  return [`CASE WHEN ${p}status_code BETWEEN 100 AND 999 THEN ${p}status_code END`, ...legacy];
}

function accountFailureSql(table: 'request_logs' | 'usage_records') {
  const p = `${table}.`;
  const field = (key: string, column = true) => column ? `COALESCE(${p}${key}, ${p}extras->>'${key}', '')` : `COALESCE(${p}extras->>'${key}', '')`;
  const statuses = historyStatuses(table).map(status => `${status} >= 400`).join(' OR ');
  return `(NULLIF(${p}extras->>'account_failure_history_cleared_at', '') IS NULL AND (${statuses}
    OR ${p}blocked IS TRUE OR NULLIF(${field('block_reason', table === 'request_logs')}, '') IS NOT NULL
    OR lower(${field('status')}) IN ('error', 'failed', 'cancelled', 'blocked')
    OR lower(${field('stream_terminal_state', false)}) IN ('failed', 'upstream_error', 'adapter_error', 'incomplete', 'client_cancelled')
    OR lower(${field('error_code', false)}) IN ('client_cancelled', 'client_disconnected')
    OR lower(${field('error_message', table === 'request_logs')}) IN ('client_cancelled', 'client_disconnected'))) `;
}

/** A usage copy is a fallback only when no request log remains. Check all
 * matching logs, including successful/cleared rows, before ORDER/LIMIT. */
function orphanFailureUsageSql() {
  const value = (alias: string, field: string) => `COALESCE(${alias}.${quote(field)}::text, ${alias}.extras->>'${field}', '')`;
  const account = (alias: string) => `COALESCE(NULLIF(${value(alias, 'account_id')}, ''), NULLIF(${value(alias, 'oauth_account_id')}, ''), '')`;
  const model = (alias: string) => `COALESCE(NULLIF(${value(alias, 'request_model')}, ''), ${value(alias, 'model')})`;
  const timestamp = (alias: string) => `COALESCE(${alias}.extras->>'created_at', ${alias}.extras->>'createdAt', to_char(${alias}.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), '')`;
  const numeric = (alias: string, field: string, legacy?: string) => legacy
    ? `COALESCE(${alias}.extras->>'${legacy}', ${alias}.${quote(field)}::text, ${alias}.extras->>'${field}', '')`
    : value(alias, field);
  const same = [
    `${account('l')} = ${account('usage_records')}`,
    ...['user_id', 'client_id'].map(field => `${value('l', field)} = ${value('usage_records', field)}`),
    `${model('l')} = ${model('usage_records')}`,
    `${timestamp('l')} = ${timestamp('usage_records')}`,
    `(NULLIF(${value('l', 'trace_id')}, '') IS NULL OR NULLIF(${value('usage_records', 'trace_id')}, '') IS NULL OR ${value('l', 'trace_id')} = ${value('usage_records', 'trace_id')})`,
    ...[['input_tokens'], ['output_tokens'], ['cache_read_input_tokens', 'cache_read'], ['cache_creation_input_tokens', 'cache_write']].map(([field, legacy]) => `${numeric('l', field!, legacy)} = ${numeric('usage_records', field!, legacy)}`),
  ].join(' AND ');
  const accountMatch = `(l.account_id = COALESCE(usage_records.account_id, usage_records.oauth_account_id)
    OR l.oauth_account_id = COALESCE(usage_records.account_id, usage_records.oauth_account_id)
    OR (l.extras ? 'account_id' AND l.extras->>'account_id' = ${account('usage_records')})
    OR (l.extras ? 'oauth_account_id' AND l.extras->>'oauth_account_id' = ${account('usage_records')}))`;
  const requestLogId = `CASE WHEN usage_records.extras->>'request_log_id' ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN (usage_records.extras->>'request_log_id')::uuid END`;
  // Keep the primary-key, trace and identity probes separate. Combining all
  // predicates in one OR forces a full request-log scan for every candidate.
  return `(NOT EXISTS (SELECT 1 FROM request_logs l WHERE l.id = usage_records.id)
    AND NOT EXISTS (SELECT 1 FROM request_logs l WHERE l.id = ${requestLogId})
    AND NOT EXISTS (SELECT 1 FROM request_logs l WHERE ${accountMatch}
      AND NULLIF(${value('usage_records', 'trace_id')}, '') IS NOT NULL AND ${value('l', 'trace_id')} = ${value('usage_records', 'trace_id')})
    AND NOT EXISTS (SELECT 1 FROM request_logs l WHERE l.created_at = usage_records.created_at AND ${same})
    AND NOT EXISTS (SELECT 1 FROM request_logs l WHERE (l.extras ? 'created_at' OR l.extras ? 'createdAt'
      OR usage_records.extras ? 'created_at' OR usage_records.extras ? 'createdAt') AND ${accountMatch} AND ${same}))`;
}

const logText = (column: string, extra: string) => `lower(COALESCE(NULLIF(${column}, ''), NULLIF(extras->>'${extra}', ''), ''))`;
const logIdentity = (stored: string | null, extra: string, lookup: string) =>
  `lower(COALESCE(${stored ? `NULLIF(${stored}, '')` : 'NULL'}, NULLIF(extras->>'${extra}', ''), (${lookup}), ''))`;

function historyTimestamp(value: string | number | Date | null | undefined): string | null {
  if (value == null || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

/** Read only the history window a console page can display. Column filters use
 * indexes; exceptional legacy JSON values remain visible through OR fallbacks. */
export async function readHistoryWindow(client: PoolClient, name: 'logs' | 'usage', query: HistoryQuery = {}): Promise<DomainRow[]> {
  const entity = entityFor(name);
  const since = historyTimestamp(query.since), until = historyTimestamp(query.until);
  const clauses: string[] = [];
  const parameters: unknown[] = [];
  const next = (value: unknown) => { parameters.push(value); return `$${parameters.length}`; };
  // Every OR branch below must be index-backed or PostgreSQL falls back to a
  // full scan of the history table: the typed column compares natively
  // (uuid / timestamptz, never `::text`) and each legacy extras fallback is
  // guarded by `extras ? key`, matching the partial indexes of migration 009.
  // A uuid column renders as lowercase canonical text, so a value of any other
  // shape could only ever have matched through extras; that is preserved.
  if (since !== null) {
    const marker = next(since);
    clauses.push(`(created_at >= ${marker} OR (extras ? 'created_at' AND (extras->>'created_at')::timestamptz >= ${marker}))`);
  }
  if (until !== null) {
    const marker = next(until);
    clauses.push(`(created_at <= ${marker} OR (extras ? 'created_at' AND (extras->>'created_at')::timestamptz <= ${marker}))`);
  }
  const add = (column: string, value: string | null | undefined) => {
    if (!value) return;
    const fallback = `(extras ? '${column}' AND extras->>'${column}' = ${next(value)}::text)`;
    clauses.push(canonicalUuid(value) ? `(${quote(column)} = ${next(value)}::uuid OR ${fallback})` : fallback);
  };
  add('user_id', query.userId);
  add('client_id', query.clientId);
  if (query.accountIds) {
    const texts = next(query.accountIds), uuids = next(query.accountIds.filter(canonicalUuid));
    const unassigned = query.unassignedUserId ? ` OR (COALESCE(account_id::text, oauth_account_id::text, NULLIF(extras->>'account_id', ''), NULLIF(extras->>'oauth_account_id', '')) IS NULL AND COALESCE(user_id::text, extras->>'user_id') = ${next(query.unassignedUserId)}::text)` : '';
    clauses.push(`(account_id = ANY(${uuids}::uuid[]) OR oauth_account_id = ANY(${uuids}::uuid[]) OR (extras ? 'account_id' AND extras->>'account_id' = ANY(${texts}::text[])) OR (extras ? 'oauth_account_id' AND extras->>'oauth_account_id' = ANY(${texts}::text[]))${unassigned})`);
  }
  if (!clauses.length) clauses.push('true');
  if (name === 'logs' && query.filters) requestLogFilterSql(query.filters, clauses, parameters);
  if (name === 'usage' && query.filters?.status === 'account_failure_history') {
    clauses.push(accountFailureSql('usage_records'), orphanFailureUsageSql());
    const excluded = query.filters.excludeIds?.filter(canonicalUuid);
    if (excluded?.length) clauses.push(`NOT (id = ANY(${next(excluded)}::uuid[]))`);
  }
  if (query.cursorAt || query.cursorId) {
    parameters.push(historyTimestamp(query.cursorAt), query.cursorId || null);
    const at = `$${parameters.length - 1}`, id = `$${parameters.length}`;
    clauses.push(canonicalUuid(query.cursorId)
      ? `((created_at, id) < (${at}::timestamptz, ${id}::uuid) OR (${at}::timestamptz IS NULL AND id::text < ${id}::text))`
      : `((created_at < ${at}::timestamptz OR created_at = ${at}::timestamptz AND id::text < ${id}::text) OR (${at}::timestamptz IS NULL AND id::text < ${id}::text))`);
  }
  // Callers pass `limit: null` to mean "no limit"; Number(null) is 0, which
  // would otherwise clamp to LIMIT 1 and drop every row but the newest.
  const rawLimit = query.limit as unknown;
  const limit = rawLimit == null || rawLimit === '' || !Number.isFinite(Number(rawLimit)) ? null : Math.min(5000, Math.max(1, Math.trunc(Number(rawLimit))));
  if (limit !== null) parameters.push(limit);
  const result = await client.query(`SELECT * FROM ${quote(entity.table)} WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC NULLS LAST, id DESC${limit === null ? '' : ` LIMIT $${parameters.length}`}`, parameters);
  return result.rows.map((row: DatabaseRow) => decode(row, entity));
}

function requestLogFilterSql(filters: RequestLogFilters, clauses: string[], parameters: unknown[]) {
  const add = (sql: string, ...values: unknown[]) => { parameters.push(...values); clauses.push(sql); };
  const marker = (offset = 0) => `$${parameters.length + 1 + offset}`;
  const displayedUser = logIdentity(null, 'user_email', "SELECT COALESCE(email, username, '') FROM users WHERE id::text = COALESCE(request_logs.user_id::text, request_logs.extras->>'user_id')");
  const displayedClient = logIdentity('client_name', 'client_name', "SELECT COALESCE(name, '') FROM api_keys WHERE id::text = COALESCE(request_logs.client_id::text, request_logs.extras->>'client_id')");
  const displayedAccount = logIdentity(null, 'oauth_account_name', "SELECT COALESCE(name, email, '') FROM oauth_accounts WHERE id::text = COALESCE(request_logs.oauth_account_id::text, request_logs.account_id::text, request_logs.extras->>'oauth_account_id', request_logs.extras->>'account_id')");
  const groupExpression = `COALESCE(NULLIF(group_id::text, ''), NULLIF(extras->>'selected_group_id', ''), NULLIF(extras->>'group_id', ''), (SELECT group_id::text FROM api_keys WHERE id::text = COALESCE(request_logs.client_id::text, request_logs.extras->>'client_id')), (SELECT COALESCE(group_id::text, (SELECT group_id::text FROM oauth_account_groups WHERE parent_id = oauth_accounts.id ORDER BY ordinal LIMIT 1)) FROM oauth_accounts WHERE id::text = COALESCE(request_logs.oauth_account_id::text, request_logs.account_id::text, request_logs.extras->>'oauth_account_id', request_logs.extras->>'account_id')))`;
  // Cast legacy aliases independently: blank, nonnumeric and oversized JSON
  // values must not break the entire request history query.
  const statusCode = `COALESCE(${historyStatuses().join(', ')})`;
  const rowStatus = `lower(COALESCE(status, extras->>'status', ''))`;
  const cancellation = `(${rowStatus} = 'cancelled' OR lower(COALESCE(extras->>'stream_terminal_state', '')) = 'client_cancelled' OR lower(COALESCE(block_reason, error_message, extras->>'error_code', '')) IN ('client_cancelled', 'client_disconnected') OR ${statusCode} = 499)`;
  const blocked = `(NOT ${cancellation} AND (blocked IS TRUE OR NULLIF(block_reason, '') IS NOT NULL OR lower(COALESCE(block_source, '')) = 'gw'))`;
  if (filters.q) add(`lower(row_to_json(request_logs)::text) LIKE ${marker()}`, `%${filters.q.toLowerCase()}%`);
  if (filters.userEmail) add(`${displayedUser} LIKE ${marker()}`, `%${filters.userEmail.toLowerCase()}%`);
  if (filters.clientName) add(`${displayedClient} LIKE ${marker()}`, `%${filters.clientName.toLowerCase()}%`);
  if (filters.accountName) add(`${displayedAccount} LIKE ${marker()}`, `%${filters.accountName.toLowerCase()}%`);
  if (filters.groupId === '__none__') clauses.push(`(${groupExpression}) IS NULL`);
  else if (filters.groupId) add(`(${groupExpression}) = ${marker()}`, filters.groupId);
  if (filters.model) {
    const needle = `%${filters.model.toLowerCase()}%`;
    add(`(${logText('request_model', 'request_model')} LIKE ${marker()} OR ${logText('model', 'model')} LIKE ${marker(1)})`, needle, needle);
  }
  if (filters.exactModel) add(`COALESCE(NULLIF(request_model, ''), NULLIF(extras->>'request_model', ''), NULLIF(model, ''), NULLIF(extras->>'model', '')) = ${marker()}`, filters.exactModel);
  if (filters.traceId) add(`COALESCE(trace_id, extras->>'trace_id', '') = ${marker()}`, filters.traceId);
  if (filters.responseStatus != null && filters.responseStatus !== '') add(`${statusCode}::text = ${marker()}`, String(filters.responseStatus));
  if (filters.status === 'account_failure_history') {
    clauses.push(accountFailureSql('request_logs'));
  }
  else if (filters.status === 'cancelled') clauses.push(cancellation);
  else if (filters.status === 'blocked') clauses.push(blocked);
  else if (filters.status === 'success') clauses.push(`(NOT ${cancellation} AND NOT ${blocked} AND ${statusCode} >= 200 AND ${statusCode} < 400)`);
  else if (filters.status === 'error') clauses.push(`(NOT ${cancellation} AND (${blocked} OR ${statusCode} >= 400 OR ${rowStatus} = 'error' OR NULLIF(COALESCE(block_source, extras->>'block_source'), '') IN ('gw', 'up')))`);
  else if (filters.status) add(`${rowStatus} = ${marker()}`, filters.status.toLowerCase());
  if (filters.blockSource) add(`lower(COALESCE(block_source, extras->>'block_source', '')) = ${marker()}`, filters.blockSource.toLowerCase());
  if (filters.streaming != null) add(`COALESCE(streaming, (extras->>'streaming')::boolean) = ${marker()}`, filters.streaming);
  if (filters.blockReasons?.length) add(`COALESCE(block_reason, extras->>'block_reason', '') = ANY(${marker()}::text[])`, filters.blockReasons);
}

export async function readSessionByTokenHash(client: PoolClient, hash: string): Promise<DomainRow | null> {
  const result = await client.query("SELECT * FROM sessions WHERE (NOT extras ? 'token_hash' AND token_hash = $1) OR (extras ? 'token_hash' AND extras->'token_hash' = to_jsonb($1::text)) ORDER BY ordinal, id LIMIT 1", [hash]);
  return result.rows[0] ? decode(result.rows[0], entityFor('sessions')) : null;
}

export async function readState(client: PoolClient, names = Object.keys(ENTITIES)): Promise<DomainState> {
  const metadata = await client.query('SELECT schema_version, created_at, updated_at FROM gateway_metadata WHERE singleton = true');
  const raw = metadata.rows[0] || {};
  const state: DomainState = { schema_version: Number(raw.schema_version || 1), created_at: raw.created_at?.toISOString() || new Date().toISOString(), updated_at: raw.updated_at?.toISOString() || new Date().toISOString() };
  for (const name of names) state[name] = await readCollection(client, name);
  return state;
}

async function upsertRow(client: PoolClient, row: DomainRow, entity: Entity, ordinal: number): Promise<void> {
  const detail = entity.table === 'request_logs' ? extractRequestDetail(row) : {};
  const data = encode(entity.table === 'request_logs' ? withoutRequestDetail(row) : row, entity, ordinal), names = Object.keys(data);
  await client.query(`INSERT INTO ${quote(entity.table)} (${names.map(quote).join(',')}) VALUES (${names.map((_,i)=>`$${i+1}`).join(',')}) ON CONFLICT(id) DO UPDATE SET ${names.filter(n=>n!=='id').map(name=>`${quote(name)}=EXCLUDED.${quote(name)}`).join(',')}`, Object.values(data));
  if (Object.keys(detail).length) await client.query('INSERT INTO request_log_details(log_id, details) VALUES ($1,$2::jsonb) ON CONFLICT(log_id) DO UPDATE SET details = EXCLUDED.details', [row.id, JSON.stringify(detail)]);
}

/** Runs under the gateway write lock; the retained entry commits with both deletions. */
export async function clearAuditHistory(client: PoolClient, makeRecord: (deleted: number) => DomainRow): Promise<number> {
  const canonical = await client.query('DELETE FROM audit_logs');
  const legacy = await client.query('DELETE FROM monitoring_audit_logs');
  const deleted = (canonical.rowCount ?? 0) + (legacy.rowCount ?? 0);
  await upsertRow(client, makeRecord(deleted), entityFor('auditLogs'), 0);
  await client.query('UPDATE console_read_revision SET revision = revision + 1 WHERE singleton = true');
  await client.query('UPDATE gateway_metadata SET updated_at = now() WHERE singleton = true');
  return deleted;
}

async function writeRelations(client: PoolClient, row: DomainRow, entity: Entity): Promise<void> {
  for (const [field, [table, , targetCol]] of Object.entries(entity.arrays || {})) {
    await client.query(`DELETE FROM ${quote(table)} WHERE parent_id = $1`, [row.id]);
    const links = canonicalLinks(row[field]) ? row[field] : [];
    for (let index=0;index<links.length;index++) await client.query(`INSERT INTO ${quote(table)} (parent_id, ${quote(targetCol)}, ordinal) VALUES ($1,$2,$3)`, [row.id, links[index], index]);
  }
  if (entity.credentials) {
    const fields = CREDENTIAL_FIELDS.filter(field=>has(row,field) && canonicalValue(row[field], 'text'));
    if (!fields.length) { await client.query('DELETE FROM oauth_credentials WHERE account_id = $1', [row.id]); return; }
    const names = ['account_id', ...CREDENTIAL_FIELDS, 'field_names'];
    await client.query(`INSERT INTO oauth_credentials (${names.join(',')}) VALUES (${names.map((_,i)=>`$${i+1}`).join(',')}) ON CONFLICT(account_id) DO UPDATE SET ${names.filter(n=>n!=='account_id').map(n=>`${n}=EXCLUDED.${n}`).join(',')},updated_at=now()`, [row.id, ...CREDENTIAL_FIELDS.map(field=>fields.includes(field) ? row[field]??null : null), fields]);
  }
}

/** Only insert/update/delete changed entities. Domain transactions stay atomic. */
/**
 * Append-only write for history collections (request logs, usage, audit and
 * moderation logs …). Equivalent to pushing rows onto the collection inside
 * `writeStateDiff`, without reading the existing history: ordinals continue
 * after the current maximum, and an id that already exists is a duplicate
 * (never an upsert of an old row).
 */
export async function appendHistoryRows(client: PoolClient, name: string, rows: DomainRow[], schema: { schema_version: unknown; created_at?: unknown }): Promise<void> {
  if (!rows.length) return;
  const entity = entityFor(name);
  const ids = new Set<string>();
  for (const row of rows) {
    if (ids.has(row.id)) throw Object.assign(new Error(`Duplicate record in ${name}`), { code: 'duplicate_id' });
    ids.add(row.id);
  }
  const existing = await client.query(`SELECT id FROM ${quote(entity.table)} WHERE id::text = ANY($1::text[]) LIMIT 1`, [[...ids]]);
  if (existing.rows.length) throw Object.assign(new Error(`Duplicate record in ${name}`), { code: 'duplicate_id' });
  const next = await client.query(`SELECT COALESCE(MAX(ordinal) + 1, 0)::bigint AS next FROM ${quote(entity.table)}`);
  const start = Number(next.rows[0]?.next ?? 0);
  for (let index = 0; index < rows.length; index++) await upsertRow(client, rows[index]!, entity, start + index);
  for (const row of rows) await writeRelations(client, row, entity);
  await client.query(`INSERT INTO gateway_metadata (singleton,schema_version,created_at,updated_at) VALUES (true,$1,$2,now()) ON CONFLICT(singleton) DO UPDATE SET schema_version=EXCLUDED.schema_version,updated_at=now()`, [schema.schema_version, schema.created_at || new Date().toISOString()]);
}

export async function writeStateDiff(client: PoolClient, before: Record<string, unknown>, after: Record<string, unknown>): Promise<void> {
  for (const key of Object.keys(after)) {
    if (!['schema_version','created_at','updated_at'].includes(key) && !ENTITIES[key]) throw Object.assign(new Error(`Unmapped persisted state key: ${key}`), { code:'unmapped_state' });
  }
  const changes: { row: DomainRow; entity: Entity; index: number }[] = [], removals: { id: string; entity: Entity }[] = [];
  for (const [name, entity] of Object.entries(ENTITIES)) {
    const previous = new Map(((before[name]||[]) as DomainRow[]).map((row,index)=>[row.id,{row,index}]));
    const next = (after[name] || []) as DomainRow[], ids = new Set<string>();
    for (let index=0;index<next.length;index++) {
      const row = next[index]!;
      if (ids.has(row.id)) throw Object.assign(new Error(`Duplicate record in ${name}`), { code:'duplicate_id' });
      ids.add(row.id);
      const existing = previous.get(row.id);
      if (!existing || existing.index !== index || !isDeepStrictEqual(existing.row,row)) changes.push({row, entity, index});
    }
    for (const id of previous.keys()) if (!ids.has(id)) removals.push({id,entity});
  }
  // All parent rows first; the deferred foreign keys validate the final state.
  for (const {row,entity,index} of changes) await upsertRow(client,row,entity,index);
  for (const {row,entity} of changes) await writeRelations(client,row,entity);
  for (const {id,entity} of removals.reverse()) await client.query(`DELETE FROM ${quote(entity.table)} WHERE id = $1`,[id]);
  await client.query(`INSERT INTO gateway_metadata (singleton,schema_version,created_at,updated_at) VALUES (true,$1,$2,now()) ON CONFLICT(singleton) DO UPDATE SET schema_version=EXCLUDED.schema_version,updated_at=now()`, [after.schema_version, after.created_at || new Date().toISOString()]);
}

/** Single indexed lookup; large bodies never enter history list snapshots. */
export async function readRequestLogDetail(client: PoolClient, id: string): Promise<DomainRow | null> {
  const byId = UUID_RE.test(id) ? await client.query('SELECT * FROM request_logs WHERE id = $1', [id]) : { rows: [] };
  const row = byId.rows[0] || (await client.query('SELECT * FROM request_logs WHERE trace_id = $1 ORDER BY created_at DESC LIMIT 1', [id])).rows[0];
  if (!row) return null;
  const detail = await client.query('SELECT details FROM request_log_details WHERE log_id = $1', [row.id]);
  return { ...decode(row, entityFor('logs')), ...(detail.rows[0]?.details || {}) };
}

export interface PruneRequestLogsOptions { before: string; batchSize?: number; expectedRetentionDays?: number }

function legacyRequestTimestamp(field: 'created_at' | 'createdAt') {
  const value = `extras->>'${field}'`;
  const timestamp = `CASE WHEN length(${value}) = 10 THEN ${value} || 'T00:00:00Z' ELSE ${value} END`;
  return `CASE WHEN ${value} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}([Tt ][0-9]{2}:[0-9]{2}(:[0-9]{2}([.][0-9]{1,6})?)?([Zz]|[+-][0-9]{2}:?[0-9]{2}))?$'
    AND pg_input_is_valid(${timestamp}, 'timestamp with time zone') THEN (${timestamp})::timestamptz END`;
}

export async function pruneRequestLogBatch(client: PoolClient, { before, batchSize = 500, expectedRetentionDays }: PruneRequestLogsOptions): Promise<{ deleted: number; hasMore: boolean }> {
  const cutoff = Date.parse(before);
  if (!Number.isFinite(cutoff)) throw new TypeError('Invalid request-log retention boundary');
  if (expectedRetentionDays !== undefined) {
    const { rows } = await client.query<DatabaseRow>(`SELECT * FROM settings
      WHERE (CASE WHEN extras ? 'key' THEN extras->>'key' ELSE key END) = $1
      ORDER BY ordinal, id`, [REQUEST_LOG_RETENTION_KEY]);
    const retentionDays = readRequestLogRetentionDays(rows.map(row => decode(row, entityFor('settings'))));
    if (retentionDays === 0 || retentionDays !== expectedRetentionDays) return { deleted: 0, hasMore: false };
  }
  const requested = Number(batchSize);
  const size = Number.isFinite(requested) ? Math.min(1000, Math.max(1, Math.trunc(requested))) : 500;
  const legacyRow = `(extras ? 'created_at' OR (created_at IS NULL AND extras ? 'createdAt'))`;
  const effectiveLegacyTimestamp = `CASE WHEN extras ? 'created_at'
      AND extras->'created_at' NOT IN ('null'::jsonb, '""'::jsonb, 'false'::jsonb, '0'::jsonb)
    THEN ${legacyRequestTimestamp('created_at')} ELSE ${legacyRequestTimestamp('createdAt')} END`;
  const boundary = new Date(cutoff).toISOString();
  const { rows: candidates } = await client.query<DatabaseRow>(`SELECT * FROM request_logs
    WHERE created_at < $1::timestamptz AND isfinite(created_at) AND NOT (extras ? 'created_at')
    ORDER BY created_at ASC NULLS LAST, id ASC LIMIT $2 FOR UPDATE`, [boundary, size + 1]);
  const remaining = size + 1 - candidates.length;
  if (remaining > 0) {
    const { rows } = await client.query<DatabaseRow>(`SELECT * FROM request_logs
      WHERE ${legacyRow} AND (${effectiveLegacyTimestamp}) < $1::timestamptz
      ORDER BY id LIMIT $2 FOR UPDATE`, [boundary, remaining]);
    candidates.push(...rows);
  }
  const selected = candidates.slice(0, size).map(row => decode(row, entityFor('logs')));
  if (!selected.length) return { deleted: 0, hasMore: false };
  const cleared = selected.filter(row => row.account_failure_history_cleared_at);
  if (cleared.length) {
    const logIds = cleared.map(row => row.id), accounts = [...new Set(cleared.map(row => String(row.account_id || row.oauth_account_id || '')).filter(Boolean))];
    const traces = [...new Set(cleared.map(row => row.trace_id).filter((value): value is string => typeof value === 'string' && !!value))];
    const times = [...new Set(cleared.flatMap(row => {
      const at = Date.parse(String(row.created_at || row.createdAt));
      return Number.isFinite(at) ? [new Date(at).toISOString()] : [];
    }))];
    const accountScope = `(account_id = ANY($2::uuid[]) OR oauth_account_id = ANY($2::uuid[])
      OR extras->>'account_id' = ANY($3::text[]) OR extras->>'oauth_account_id' = ANY($3::text[]))`;
    const associated = await client.query<DatabaseRow>(`SELECT * FROM usage_records WHERE id = ANY($1::uuid[])
      OR extras->>'request_log_id' = ANY($6::text[]) OR (${accountScope} AND (
        trace_id = ANY($4::text[]) OR extras->>'trace_id' = ANY($4::text[])
        OR (NOT (extras ? 'created_at') AND EXISTS (SELECT 1 FROM unnest($5::timestamptz[]) AS times(start_at)
          WHERE created_at >= times.start_at AND created_at < times.start_at + interval '1 millisecond'))
        OR (${legacyRow} AND date_trunc('milliseconds', ${effectiveLegacyTimestamp}) = ANY($5::timestamptz[]))))`,
    [logIds, accounts.filter(canonicalUuid), accounts, traces, times, logIds]);
    const usage = associated.rows.map(row => decode(row, entityFor('usage')));
    const keys = [...new Set(usage.map(row => String(row.account_id || row.oauth_account_id || '')).filter(Boolean))]
      .map(account => `account_failure_history:${account}`);
    const settingRows = await client.query("SELECT * FROM settings WHERE key = ANY($1::text[]) OR extras->>'key' = ANY($1::text[]) FOR UPDATE", [keys]);
    const settings = settingRows.rows.map((row: DatabaseRow) => decode(row, entityFor('settings')));
    const previous = new Map(settings.map(row => [row.id, structuredClone(row)]));
    const state = { logs: cleared, usage, settings };
    preserveClearedFailureUsage(state, new Date().toISOString());
    const ordinals = new Map(settingRows.rows.map(row => [row.id, Number(row.ordinal)]));
    let ordinal = Number((await client.query('SELECT COALESCE(max(ordinal), -1) AS ordinal FROM settings')).rows[0].ordinal);
    for (const setting of state.settings) if (!isDeepStrictEqual(previous.get(setting.id), setting)) {
      await upsertRow(client, setting, entityFor('settings'), ordinals.get(setting.id) ?? ++ordinal);
    }
  }
  const removed = await client.query('DELETE FROM request_logs WHERE id = ANY($1::uuid[]) RETURNING id', [selected.map(row => row.id)]);
  if (removed.rowCount) await client.query('UPDATE gateway_metadata SET updated_at = now() WHERE singleton = true');
  return { deleted: removed.rowCount ?? 0, hasMore: candidates.length > size };
}

export interface AccountLifecycleLogSummary {
  earliestLogAt: number | null;
  byAccount: Record<string, { firstRateLimitAt: number; firstRecoveredAt: number | null }>;
}

export interface MetricsSummaryResult {
  totals: {
    total: number; ok: number; gw: number; up: number;
    latency_n: number; latency_p50: number | null; latency_p95: number | null;
    first_n: number; first_p50: number | null; first_p95: number | null;
  };
  byReason: Array<{ reason: string; source: string; n: number }>;
  latencyByModel: Array<{ model: string; p50: number | null; p95: number | null; n: number }>;
  firstByModel: Array<{ model: string; p50: number | null; p95: number | null; n: number }>;
  volumeByModel: Array<{ label: string; n: number }>;
  volumeByAccount: Array<{ label: string; n: number }>;
}

export interface CacheMonitorSummaryResult {
  buckets: Record<string, { requests: number; fullMisses: number; read: number; write: number; write1h: number; input: number }>;
  hourly: Array<{ hour: string; requests: number; staleMisses: number; freshMisses: number; writes: number; writes1h: number }>;
  waste: { staleMissRequests: number; staleMissWriteTokens: number; staleMissCost: number; totalWriteTokens: number; totalCost: number };
  topClients: Array<{ id: string; name: string | null; requests: number; staleMissRequests: number; staleMissWriteTokens: number; staleMissCost: number }>;
  topAccounts: Array<{ id: string; name: string | null; requests: number; staleMissRequests: number; staleMissWriteTokens: number; staleMissCost: number }>;
}

const REQUEST_LOG_LEGACY_TIMESTAMP_SQL = `(created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt')`;

function jsonbNumberSql(expr: string, fallbackSql: string): string {
  return `(CASE
    WHEN (${expr}) IS NULL THEN ${fallbackSql}
    WHEN jsonb_typeof(${expr}) = 'number' THEN ((${expr}) #>> '{}')::float8
    WHEN jsonb_typeof(${expr}) = 'null' THEN 0::float8
    WHEN jsonb_typeof(${expr}) = 'boolean' THEN CASE WHEN (${expr})::boolean THEN 1::float8 ELSE 0::float8 END
    WHEN jsonb_typeof(${expr}) = 'string' AND btrim((${expr}) #>> '{}') = '' THEN 0::float8
    WHEN jsonb_typeof(${expr}) = 'string' AND btrim((${expr}) #>> '{}') ~ '^[+-]?([0-9]{1,30}(\\.[0-9]{1,30})?|\\.[0-9]{1,30})([eE][+-]?[0-9]{1,2})?$' THEN btrim((${expr}) #>> '{}')::float8
    ELSE ${fallbackSql}
  END)`;
}

/**
 * Aggregated request_logs summary for /admin/account-lifecycle.
 * Returns null when any row carries a non-canonical timestamp (legacy extras or
 * NULL/infinite created_at), letting the caller fall back to the JS path.
 */
export async function readAccountLifecycleLogs(client: PoolClient, fromIso: string, toIso: string): Promise<AccountLifecycleLogSummary | null> {
  const probe = await client.query<{ has_legacy: boolean; earliest_at: Date | string | null }>(`
    SELECT
      EXISTS (SELECT 1 FROM request_logs WHERE ${REQUEST_LOG_LEGACY_TIMESTAMP_SQL}) AS has_legacy,
      (SELECT MIN(created_at) FROM request_logs) AS earliest_at
  `);
  const meta = probe.rows[0];
  if (!meta || meta.has_legacy) return null;
  const earliestLogAt = meta.earliest_at ? new Date(meta.earliest_at).getTime() : null;
  const statusNum = jsonbNumberSql(
    `COALESCE(
      CASE WHEN extras ? 'status_code' THEN NULLIF(extras->'status_code', 'null'::jsonb) ELSE to_jsonb(status_code) END,
      NULLIF(extras->'response_status', 'null'::jsonb),
      NULLIF(extras->'statusCode', 'null'::jsonb)
    )`,
    `CASE WHEN row_status = 'success' THEN 200::float8 ELSE 0::float8 END`,
  );
  const { rows } = await client.query<{ acc_id: string; first_limited_at: Date | string; first_recovered_at: Date | string | null }>(`
    WITH scoped AS MATERIALIZED (
      SELECT
        COALESCE(
          NULLIF(account_id::text, ''),
          NULLIF(extras->>'account_id', ''),
          NULLIF(oauth_account_id::text, ''),
          NULLIF(extras->>'oauth_account_id', '')
        ) AS acc_id,
        created_at,
        CASE WHEN extras ? 'status' THEN CASE WHEN jsonb_typeof(extras->'status') = 'string' THEN extras->>'status' ELSE NULL END ELSE status END AS row_status,
        extras,
        status_code
      FROM request_logs
      WHERE created_at >= $1::timestamptz AND created_at <= $2::timestamptz
    ),
    classified AS MATERIALIZED (
      SELECT
        acc_id,
        created_at,
        row_status = 'success' AS is_success,
        ${statusNum} AS status_num
      FROM scoped
      WHERE acc_id IS NOT NULL
    ),
    first_limited AS (
      SELECT acc_id, MIN(created_at) AS first_limited_at
      FROM classified
      WHERE status_num = 429
      GROUP BY acc_id
    )
    SELECT
      fl.acc_id,
      fl.first_limited_at,
      MIN(c.created_at) FILTER (
        WHERE date_trunc('milliseconds', c.created_at) > date_trunc('milliseconds', fl.first_limited_at)
          AND (c.is_success OR (c.status_num >= 200 AND c.status_num < 400))
      ) AS first_recovered_at
    FROM first_limited fl
    LEFT JOIN classified c ON c.acc_id = fl.acc_id
    GROUP BY fl.acc_id, fl.first_limited_at
  `, [fromIso, toIso]);
  const byAccount: Record<string, { firstRateLimitAt: number; firstRecoveredAt: number | null }> = {};
  for (const row of rows) {
    const limitedMs = new Date(row.first_limited_at).getTime();
    if (!Number.isFinite(limitedMs)) continue;
    const recoveredMs = row.first_recovered_at ? new Date(row.first_recovered_at).getTime() : null;
    byAccount[row.acc_id] = {
      firstRateLimitAt: limitedMs,
      firstRecoveredAt: recoveredMs !== null && Number.isFinite(recoveredMs) ? recoveredMs : null,
    };
  }
  return { earliestLogAt: earliestLogAt !== null && Number.isFinite(earliestLogAt) ? earliestLogAt : null, byAccount };
}

/**
 * Single-query PostgreSQL aggregation for /admin/metrics (counts, byReason,
 * exact linear-interpolation p50/p95 via percentile_cont, and volume breakdowns).
 * Returns null when request_logs contains non-canonical timestamps.
 */
export async function readMetricsSummary(client: PoolClient, fromIso: string, toIso: string): Promise<MetricsSummaryResult | null> {
  const probe = await client.query<{ has_legacy: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM request_logs WHERE ${REQUEST_LOG_LEGACY_TIMESTAMP_SQL}) AS has_legacy
  `);
  if (probe.rows[0]?.has_legacy) return null;

  const cancelStatus = jsonbNumberSql(
    `COALESCE(
      CASE WHEN l.extras ? 'status_code' THEN NULLIF(l.extras->'status_code', 'null'::jsonb) ELSE to_jsonb(l.status_code) END,
      NULLIF(l.extras->'response_status', 'null'::jsonb)
    )`,
    `NULL::float8`,
  );
  const rawNormStatus = jsonbNumberSql(
    `COALESCE(
      NULLIF(l.extras->'response_status', 'null'::jsonb),
      CASE WHEN l.extras ? 'status_code' THEN NULLIF(l.extras->'status_code', 'null'::jsonb) ELSE to_jsonb(l.status_code) END,
      NULLIF(l.extras->'statusCode', 'null'::jsonb)
    )`,
    `CASE WHEN raw_status_str = 'success' THEN 200::float8 ELSE 500::float8 END`,
  );
  const rawLatency = jsonbNumberSql(
    `CASE WHEN l.extras ? 'latency_ms' THEN NULLIF(l.extras->'latency_ms', 'null'::jsonb) ELSE to_jsonb(l.latency_ms) END`,
    `NULL::float8`,
  );
  const rawFirstToken = jsonbNumberSql(
    `CASE WHEN l.extras ? 'first_token_ms' THEN NULLIF(l.extras->'first_token_ms', 'null'::jsonb) ELSE to_jsonb(l.first_token_ms) END`,
    `NULL::float8`,
  );
  const rawWeight = jsonbNumberSql(
    `CASE WHEN l.extras ? 'n' THEN l.extras->'n' ELSE NULL::jsonb END`,
    `1::float8`,
  );

  const { rows } = await client.query<{ summary: MetricsSummaryResult }>(`
    WITH raw_rows AS (
      SELECT
        l.extras,
        l.status_code,
        l.latency_ms,
        l.first_token_ms,
        CASE WHEN l.extras ? 'status' THEN CASE WHEN jsonb_typeof(l.extras->'status') = 'string' THEN l.extras->>'status' ELSE NULL END ELSE l.status END AS raw_status_str,
        CASE WHEN jsonb_typeof(l.extras->'stream_terminal_state') = 'string' THEN l.extras->>'stream_terminal_state' ELSE NULL END AS raw_stream_state_str,
        CASE WHEN l.extras ? 'block_reason' THEN CASE WHEN jsonb_typeof(l.extras->'block_reason') = 'string' THEN l.extras->>'block_reason' ELSE NULL END ELSE l.block_reason END AS raw_block_reason_str,
        CASE WHEN l.extras ? 'block_reason' THEN NULLIF(l.extras->>'block_reason', '') ELSE NULLIF(l.block_reason, '') END AS raw_block_reason_txt,
        CASE WHEN jsonb_typeof(l.extras->'error_code') = 'string' THEN l.extras->>'error_code' ELSE NULL END AS raw_error_code_str,
        NULLIF(l.extras->>'error_code', '') AS raw_error_code_txt,
        CASE WHEN l.extras ? 'error_message' THEN CASE WHEN jsonb_typeof(l.extras->'error_message') = 'string' THEN l.extras->>'error_message' ELSE NULL END ELSE l.error_message END AS raw_error_message_str,
        CASE WHEN l.extras ? 'block_source' THEN NULLIF(l.extras->>'block_source', '') ELSE NULLIF(l.block_source, '') END AS raw_block_source,
        CASE
          WHEN l.extras ? 'blocked' THEN l.extras->'blocked' IN ('true'::jsonb, '"true"'::jsonb, '"1"'::jsonb, '1'::jsonb)
          ELSE COALESCE(l.blocked, false)
        END AS raw_blocked,
        CASE
          WHEN l.extras ? 'streaming' THEN l.extras->'streaming' = 'true'::jsonb
          ELSE COALESCE(l.streaming, false)
        END AS is_streaming,
        COALESCE(
          NULLIF(CASE WHEN l.extras ? 'request_model' THEN l.extras->>'request_model' ELSE l.request_model END, ''),
          NULLIF(CASE WHEN l.extras ? 'model' THEN l.extras->>'model' ELSE l.model END, ''),
          'unknown'
        ) AS model_label,
        COALESCE(
          NULLIF(CASE WHEN l.extras ? 'oauth_account_id' THEN l.extras->>'oauth_account_id' ELSE l.oauth_account_id::text END, ''),
          NULLIF(CASE WHEN l.extras ? 'account_id' THEN l.extras->>'account_id' ELSE l.account_id::text END, '')
        ) AS acc_id,
        NULLIF(
          COALESCE(
            NULLIF(l.extras->>'oauth_account_name', ''),
            NULLIF(l.extras->>'account_name', ''),
            NULLIF(l.extras->>'oauthAccountName', '')
          ),
          '—'
        ) AS recorded_name,
        ${cancelStatus} AS cancel_status_num,
        ${rawLatency} AS parsed_latency,
        ${rawFirstToken} AS parsed_first_token,
        ${rawWeight} AS weight_n
      FROM request_logs l
      WHERE l.created_at >= $1::timestamptz
        AND l.created_at <= $2::timestamptz
        AND l.created_at > to_timestamp(0)
    ),
    normalized AS (
      SELECT
        r.model_label,
        COALESCE(
          r.recorded_name,
          NULLIF(CASE WHEN a.extras ? 'name' THEN a.extras->>'name' ELSE a.name END, ''),
          NULLIF(CASE WHEN a.extras ? 'email' THEN a.extras->>'email' ELSE a.email END, ''),
          r.acc_id,
          '—'
        ) AS account_label,
        r.weight_n,
        r.is_streaming,
        r.parsed_latency,
        r.parsed_first_token,
        (
          lower(btrim(COALESCE(r.raw_status_str, ''))) = 'cancelled'
          OR lower(btrim(COALESCE(r.raw_stream_state_str, ''))) = 'client_cancelled'
          OR lower(btrim(COALESCE(r.raw_block_reason_str, ''))) IN ('client_cancelled', 'client_disconnected')
          OR lower(btrim(COALESCE(r.raw_error_code_str, ''))) IN ('client_cancelled', 'client_disconnected')
          OR lower(btrim(COALESCE(r.raw_error_message_str, ''))) IN ('client_cancelled', 'client_disconnected')
          OR COALESCE(r.cancel_status_num = 499, false)
        ) AS is_cancelled,
        r.raw_blocked,
        r.raw_block_source,
        r.raw_block_reason_txt,
        r.raw_error_code_txt,
        ${rawNormStatus.replace(/\bl\./g, 'r.')} AS raw_norm_status
      FROM raw_rows r
      LEFT JOIN oauth_accounts a ON a.id::text = r.acc_id
    ),
    classified AS (
      SELECT
        model_label,
        account_label,
        weight_n,
        is_streaming,
        is_cancelled,
        parsed_latency,
        parsed_first_token,
        CASE WHEN is_cancelled THEN 499::float8 ELSE raw_norm_status END AS norm_status,
        CASE
          WHEN is_cancelled THEN false
          ELSE (
            COALESCE(raw_blocked, false)
            OR COALESCE(raw_block_source = 'gw', false)
            OR (raw_block_source IS NULL AND raw_block_reason_txt IS NOT NULL)
          )
        END AS is_blocked,
        CASE
          WHEN is_cancelled THEN 'client'
          ELSE COALESCE(
            raw_block_source,
            CASE
              WHEN (
                COALESCE(raw_blocked, false)
                OR COALESCE(raw_block_source = 'gw', false)
                OR (raw_block_source IS NULL AND raw_block_reason_txt IS NOT NULL)
              ) THEN 'gw'
              WHEN COALESCE(raw_norm_status >= 400, false) THEN 'up'
              ELSE NULL
            END
          )
        END AS norm_source,
        raw_block_reason_txt,
        raw_error_code_txt
      FROM normalized
    ),
    base AS MATERIALIZED (
      SELECT
        model_label,
        account_label,
        weight_n,
        is_cancelled,
        is_blocked,
        norm_status,
        norm_source,
        COALESCE(
          CASE WHEN is_cancelled THEN raw_error_code_txt ELSE COALESCE(raw_block_reason_txt, raw_error_code_txt) END,
          CASE WHEN norm_source = 'gw' THEN 'blocked' ELSE 'upstream_error' END
        ) AS norm_reason,
        COALESCE(norm_status >= 200 AND norm_status < 300 AND NOT is_blocked, false) AS is_success,
        CASE
          WHEN COALESCE(norm_status >= 200 AND norm_status < 300 AND NOT is_blocked, false) AND parsed_latency IS NOT NULL AND parsed_latency >= 0
          THEN parsed_latency ELSE NULL
        END AS valid_latency,
        CASE
          WHEN COALESCE(norm_status >= 200 AND norm_status < 300 AND NOT is_blocked, false) AND is_streaming AND parsed_first_token IS NOT NULL AND parsed_first_token >= 0
          THEN parsed_first_token ELSE NULL
        END AS valid_first_token
      FROM classified
    )
    SELECT jsonb_build_object(
      'totals', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'ok', COUNT(*) FILTER (WHERE is_success)::int,
          'gw', COUNT(*) FILTER (WHERE is_blocked OR COALESCE(norm_source = 'gw', false))::int,
          'up', COUNT(*) FILTER (WHERE NOT is_cancelled AND NOT is_blocked AND (COALESCE(norm_source = 'up', false) OR COALESCE(norm_status >= 400, false)))::int,
          'latency_n', COUNT(valid_latency)::int,
          'latency_p50', percentile_cont(0.5) WITHIN GROUP (ORDER BY valid_latency),
          'latency_p95', percentile_cont(0.95) WITHIN GROUP (ORDER BY valid_latency),
          'first_n', COUNT(valid_first_token)::int,
          'first_p50', percentile_cont(0.5) WITHIN GROUP (ORDER BY valid_first_token),
          'first_p95', percentile_cont(0.95) WITHIN GROUP (ORDER BY valid_first_token)
        )
        FROM base
      ),
      'byReason', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('reason', reason, 'source', source_name, 'n', cnt) ORDER BY cnt DESC)
        FROM (
          SELECT norm_reason AS reason, COALESCE(norm_source, CASE WHEN is_blocked THEN 'gw' ELSE 'up' END) AS source_name, COUNT(*)::int AS cnt
          FROM base
          WHERE NOT is_cancelled AND (is_blocked OR COALESCE(norm_status >= 400, false))
          GROUP BY 1, 2
        ) r
      ), '[]'::jsonb),
      'latencyByModel', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('model', model_label, 'p50', p50, 'p95', p95, 'n', cnt))
        FROM (
          SELECT model_label,
            percentile_cont(0.5) WITHIN GROUP (ORDER BY valid_latency) AS p50,
            percentile_cont(0.95) WITHIN GROUP (ORDER BY valid_latency) AS p95,
            COUNT(*)::int AS cnt
          FROM base
          WHERE valid_latency IS NOT NULL
          GROUP BY model_label
        ) lm
      ), '[]'::jsonb),
      'firstByModel', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('model', model_label, 'p50', p50, 'p95', p95, 'n', cnt))
        FROM (
          SELECT model_label,
            percentile_cont(0.5) WITHIN GROUP (ORDER BY valid_first_token) AS p50,
            percentile_cont(0.95) WITHIN GROUP (ORDER BY valid_first_token) AS p95,
            COUNT(*)::int AS cnt
          FROM base
          WHERE valid_first_token IS NOT NULL
          GROUP BY model_label
        ) fm
      ), '[]'::jsonb),
      'volumeByModel', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('label', model_label, 'n', total_n))
        FROM (
          SELECT model_label, SUM(weight_n) AS total_n
          FROM base
          GROUP BY model_label
        ) vm
      ), '[]'::jsonb),
      'volumeByAccount', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('label', account_label, 'n', total_n))
        FROM (
          SELECT account_label, SUM(weight_n) AS total_n
          FROM base
          GROUP BY account_label
        ) va
      ), '[]'::jsonb)
    ) AS summary
  `, [fromIso, toIso]);
  return rows[0]?.summary ?? null;
}

/**
 * Single-query PostgreSQL aggregation for /admin/system-monitor/cache using
 * LAG() over session_key so raw request_logs rows never cross to Node.
 * Returns null when request_logs contains non-canonical timestamps.
 */
export async function readCacheMonitorSummary(client: PoolClient, sinceIso: string, untilIso: string): Promise<CacheMonitorSummaryResult | null> {
  const probe = await client.query<{ has_legacy: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM request_logs WHERE ${REQUEST_LOG_LEGACY_TIMESTAMP_SQL}) AS has_legacy
  `);
  if (probe.rows[0]?.has_legacy) return null;

  const cacheReadSql = `GREATEST(0, trunc(${jsonbNumberSql(
    `COALESCE(CASE WHEN l.extras ? 'cache_read_input_tokens' THEN NULLIF(l.extras->'cache_read_input_tokens', 'null'::jsonb) ELSE to_jsonb(l.cache_read_input_tokens) END, NULLIF(l.extras->'cache_read', 'null'::jsonb))`,
    `0::float8`,
  )}))`;
  const cacheWriteSql = `GREATEST(0, trunc(${jsonbNumberSql(
    `COALESCE(CASE WHEN l.extras ? 'cache_creation_input_tokens' THEN NULLIF(l.extras->'cache_creation_input_tokens', 'null'::jsonb) ELSE to_jsonb(l.cache_creation_input_tokens) END, NULLIF(l.extras->'cache_write', 'null'::jsonb))`,
    `0::float8`,
  )}))`;
  const cacheWrite1hSql = `GREATEST(0, trunc(${jsonbNumberSql(
    `CASE WHEN l.extras ? 'cache_creation_1h_input_tokens' THEN NULLIF(l.extras->'cache_creation_1h_input_tokens', 'null'::jsonb) ELSE to_jsonb(l.cache_creation_1h_input_tokens) END`,
    `0::float8`,
  )}))`;
  const inputTokensSql = `GREATEST(0, trunc(${jsonbNumberSql(
    `CASE WHEN l.extras ? 'input_tokens' THEN NULLIF(l.extras->'input_tokens', 'null'::jsonb) ELSE to_jsonb(l.input_tokens) END`,
    `0::float8`,
  )}))`;
  const costSql = jsonbNumberSql(
    `COALESCE(
      CASE WHEN l.extras ? 'spend_usd' THEN NULLIF(l.extras->'spend_usd', 'null'::jsonb) ELSE to_jsonb(l.spend_usd) END,
      NULLIF(l.extras->'cost_usd', 'null'::jsonb),
      NULLIF(l.extras->'total_cost', 'null'::jsonb),
      NULLIF(l.extras->'cost', 'null'::jsonb)
    )`,
    `0::float8`,
  );

  const { rows } = await client.query<{ summary: CacheMonitorSummaryResult }>(`
    WITH scoped AS (
      SELECT
        l.id,
        l.created_at,
        (extract(epoch FROM date_trunc('milliseconds', l.created_at)) * 1000)::bigint AS at_ms,
        COALESCE(CASE WHEN l.extras ? 'client_id' THEN l.extras->>'client_id' ELSE l.client_id::text END, '') AS client_key,
        COALESCE(
          CASE WHEN l.extras ? 'oauth_account_id' THEN l.extras->>'oauth_account_id' ELSE l.oauth_account_id::text END,
          CASE WHEN l.extras ? 'account_id' THEN l.extras->>'account_id' ELSE l.account_id::text END,
          ''
        ) AS account_key,
        CASE
          WHEN NULLIF(COALESCE(l.extras->>'session_id', l.extras->>'derived_session_id', l.extras->>'session_key'), '') IS NOT NULL
            THEN 's:' || COALESCE(l.extras->>'session_id', l.extras->>'derived_session_id', l.extras->>'session_key')
          ELSE 'd:'
            || COALESCE(CASE WHEN l.extras ? 'client_id' THEN l.extras->>'client_id' ELSE l.client_id::text END, '') || '|'
            || COALESCE(
                 CASE WHEN l.extras ? 'oauth_account_id' THEN l.extras->>'oauth_account_id' ELSE l.oauth_account_id::text END,
                 CASE WHEN l.extras ? 'account_id' THEN l.extras->>'account_id' ELSE l.account_id::text END,
                 ''
               ) || '|'
            || COALESCE(
                 CASE WHEN l.extras ? 'request_model' THEN l.extras->>'request_model' ELSE l.request_model END,
                 CASE WHEN l.extras ? 'model' THEN l.extras->>'model' ELSE l.model END,
                 ''
               )
        END AS sess_key,
        ${cacheReadSql} AS cache_read,
        ${cacheWriteSql} AS cache_write,
        ${cacheWrite1hSql} AS raw_write1h,
        ${inputTokensSql} AS input_toks,
        ${costSql} AS cost_usd
      FROM request_logs l
      WHERE l.created_at >= $1::timestamptz AND l.created_at <= $2::timestamptz
    ),
    gapped AS (
      SELECT
        *,
        LAG(at_ms) OVER (PARTITION BY sess_key ORDER BY at_ms ASC, id DESC) AS prev_at_ms
      FROM scoped
    ),
    base AS MATERIALIZED (
      SELECT
        to_char(date_trunc('hour', created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS hour_key,
        client_key,
        account_key,
        cache_read,
        cache_write,
        LEAST(cache_write, raw_write1h) AS cache_write1h,
        input_toks,
        cost_usd,
        (cache_read = 0 AND cache_write > 0) AS full_miss,
        CASE
          WHEN prev_at_ms IS NULL OR (at_ms - prev_at_ms) > 3600000 THEN 'first'
          WHEN (at_ms - prev_at_ms) < 300000 THEN 'lt5m'
          WHEN (at_ms - prev_at_ms) < 600000 THEN '5-10m'
          WHEN (at_ms - prev_at_ms) < 1800000 THEN '10-30m'
          WHEN (at_ms - prev_at_ms) < 3600000 THEN '30-60m'
          ELSE 'gt60m'
        END AS bucket
      FROM gapped
    )
    SELECT jsonb_build_object(
      'buckets', COALESCE((
        SELECT jsonb_object_agg(bucket, jsonb_build_object(
          'requests', requests, 'fullMisses', full_misses,
          'read', read_toks, 'write', write_toks, 'write1h', write1h_toks, 'input', input_toks
        ))
        FROM (
          SELECT bucket, COUNT(*)::int AS requests,
            COUNT(*) FILTER (WHERE full_miss)::int AS full_misses,
            SUM(cache_read) AS read_toks, SUM(cache_write) AS write_toks,
            SUM(cache_write1h) AS write1h_toks, SUM(input_toks) AS input_toks
          FROM base GROUP BY bucket
        ) b
      ), '{}'::jsonb),
      'hourly', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'hour', hour_key, 'requests', requests,
          'staleMisses', stale_misses, 'freshMisses', fresh_misses,
          'writes', writes, 'writes1h', writes1h
        ) ORDER BY hour_key ASC)
        FROM (
          SELECT hour_key, COUNT(*)::int AS requests,
            COUNT(*) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m'))::int AS stale_misses,
            COUNT(*) FILTER (WHERE full_miss AND bucket IN ('first', 'lt5m'))::int AS fresh_misses,
            SUM(cache_write) AS writes, SUM(cache_write1h) AS writes1h
          FROM base GROUP BY hour_key
        ) h
      ), '[]'::jsonb),
      'waste', (
        SELECT jsonb_build_object(
          'staleMissRequests', COUNT(*) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m'))::int,
          'staleMissWriteTokens', COALESCE(SUM(cache_write) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0),
          'staleMissCost', COALESCE(SUM(cost_usd) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0),
          'totalWriteTokens', COALESCE(SUM(cache_write), 0),
          'totalCost', COALESCE(SUM(cost_usd), 0)
        )
        FROM base
      ),
      'topClients', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', c.client_key,
          'name', COALESCE(CASE WHEN k.extras ? 'name' THEN k.extras->>'name' ELSE k.name END, k.extras->>'email'),
          'requests', c.requests,
          'staleMissRequests', c.stale_miss_requests,
          'staleMissWriteTokens', c.stale_miss_write_tokens,
          'staleMissCost', c.stale_miss_cost
        ) ORDER BY c.stale_miss_cost DESC)
        FROM (
          SELECT client_key, COUNT(*)::int AS requests,
            COUNT(*) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m'))::int AS stale_miss_requests,
            COALESCE(SUM(cache_write) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0) AS stale_miss_write_tokens,
            COALESCE(SUM(cost_usd) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0) AS stale_miss_cost
          FROM base
          GROUP BY client_key
          ORDER BY stale_miss_cost DESC
          LIMIT 10
        ) c
        LEFT JOIN api_keys k ON k.id::text = c.client_key
      ), '[]'::jsonb),
      'topAccounts', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', a.account_key,
          'name', COALESCE(
            CASE WHEN o.extras ? 'name' THEN o.extras->>'name' ELSE o.name END,
            CASE WHEN o.extras ? 'email' THEN o.extras->>'email' ELSE o.email END
          ),
          'requests', a.requests,
          'staleMissRequests', a.stale_miss_requests,
          'staleMissWriteTokens', a.stale_miss_write_tokens,
          'staleMissCost', a.stale_miss_cost
        ) ORDER BY a.stale_miss_cost DESC)
        FROM (
          SELECT account_key, COUNT(*)::int AS requests,
            COUNT(*) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m'))::int AS stale_miss_requests,
            COALESCE(SUM(cache_write) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0) AS stale_miss_write_tokens,
            COALESCE(SUM(cost_usd) FILTER (WHERE full_miss AND bucket NOT IN ('first', 'lt5m')), 0) AS stale_miss_cost
          FROM base
          GROUP BY account_key
          ORDER BY stale_miss_cost DESC
          LIMIT 10
        ) a
        LEFT JOIN oauth_accounts o ON o.id::text = a.account_key
      ), '[]'::jsonb)
    ) AS summary
  `, [sinceIso, untilIso]);
  return rows[0]?.summary ?? null;
}
