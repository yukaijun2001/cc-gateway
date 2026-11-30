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
