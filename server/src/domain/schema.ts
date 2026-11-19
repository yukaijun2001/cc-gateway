import { randomUUID } from "node:crypto";
import { normalizeSettingRow } from "./settings-defaults.js";

/**
 * Domain DTO defaults shared by PostgreSQL repositories and isolated tests.
 * Relational persistence is defined in db/migrations, not in this module.
 */

export const COLLECTIONS = Object.freeze([
  "users",
  "sessions",
  "verificationChallenges",
  "oauthStates",
  "clients",
  "groups",
  "plans",
  "subscriptions",
  "orders",
  "logs",
  "usage",
  "vendors",
  "oauthAccounts",
  "vendorUsageQueries",
  "outboundProxies",
  "proxyTestRuns",
  "policyTemplates",
  "disguiseTemplates",
  "tlsProfiles",
  "onboardingQueue",
  "onboardingTasks",
  "onboardingRuns",
  "onboardingEvents",
  "bulkRuns",
  "settings",
  "alerts",
  "alertRules",
  "alertChannels",
  "alertDeliveries",
  "modelPricing",
  "billingFailures",
  "campaigns",
  "moderationLogs",
  "modelMappings",
  "auditLogs",
] as const);

export type CollectionName = typeof COLLECTIONS[number];
export type DomainRecord = Record<string, unknown>;
export type DomainState = DomainRecord & { schema_version: number; created_at: unknown; updated_at: unknown } & Record<CollectionName, unknown[]>;

export const SCHEMA_VERSION = 1;

// This deployment serves Anthropic Claude only. Keep the provider invariant in
// the domain schema so every HTTP adapter and direct service caller applies the
// same rule instead of accepting an arbitrary vendor value.
export const CLAUDE_PROVIDER = "anthropic";

export function normalizeClaudeProvider(value: unknown) {
  const normalized = String(value ?? CLAUDE_PROVIDER).trim().toLowerCase();
  return normalized === "claude" ? CLAUDE_PROVIDER : normalized;
}

export function isClaudeProvider(value: unknown) {
  return normalizeClaudeProvider(value) === CLAUDE_PROVIDER;
}

// These are deployment transports for Claude, never other model vendors.
export function isClaudeInferenceBackend(value: unknown) {
  // The target console exposes native Claude OAuth accounts. Docker remains a
  // supported legacy transport for explicitly-created records so old data can
  // still be edited and migrated without becoming invisible.
  return ["native", "docker"].includes(String(value ?? "").trim().toLowerCase());
}

export function isClaudeOAuthAccount(value: unknown) {
  return String(value ?? "").trim().toLowerCase() === "oauth";
}

export function isSupportedClaudeAccount(account: { provider?: unknown; auth_kind?: unknown; inference_backend?: unknown } | null | undefined) {
  return isClaudeProvider(account?.provider)
    && isClaudeOAuthAccount(account?.auth_kind ?? "oauth")
    && isClaudeInferenceBackend(account?.inference_backend ?? "native");
}

const MIGRATIONS = new Map<number, (state: DomainRecord) => DomainRecord>([
  [1, (state) => state],
]);

export function nowIso() {
  return new Date().toISOString();
}

export function makeId(_prefix = "") {
  // Business identifiers are UUID v4 in both API DTOs and PostgreSQL columns.
  return randomUUID();
}

export function emptyState(): DomainState & { created_at: string; updated_at: string } {
  const collections = Object.fromEntries(COLLECTIONS.map((name) => [name, [] as DomainRecord[]])) as Record<CollectionName, DomainRecord[]>;
  return {
    schema_version: SCHEMA_VERSION,
    created_at: nowIso(),
    updated_at: nowIso(),
    ...collections,
  };
}

export function migrateState(input: unknown, { copy = true }: { copy?: boolean } = {}): DomainState {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Persisted state must be a JSON object");
  }

  const source = input as DomainRecord;
  const rawVersion = source.schema_version ?? 0;
  const sourceVersion = Number(rawVersion);
  if (!Number.isSafeInteger(sourceVersion) || sourceVersion < 0) {
    throw new TypeError(`Invalid schema version: ${rawVersion}`);
  }
  if (sourceVersion > SCHEMA_VERSION) {
    const error = Object.assign(new Error(`State schema ${sourceVersion} is newer than supported schema ${SCHEMA_VERSION}`), { code: "schema_too_new", details: { found: sourceVersion, supported: SCHEMA_VERSION } });
    throw error;
  }

  let state = copy ? structuredClone(source) : source;
  for (let version = sourceVersion + 1; version <= SCHEMA_VERSION; version += 1) {
    const migrate = MIGRATIONS.get(version);
    if (typeof migrate !== "function") {
      const error = Object.assign(new Error(`No migration registered for schema ${version}`), { code: "missing_migration", details: { from: version - 1, to: version } });
      throw error;
    }
    state = migrate(state);
    state.schema_version = version;
  }
  for (const name of COLLECTIONS) {
    if (Object.hasOwn(state, name) && !Array.isArray(state[name])) {
      throw new TypeError(`Invalid collection ${name}: expected an array`);
    }
  }
  return ensureState(state);
}

export function ensureState(input: unknown): DomainState {
  const source = (input && typeof input === "object" ? input : {}) as DomainRecord;
  const state: DomainState = {
    ...emptyState(),
    ...source,
    schema_version: SCHEMA_VERSION,
  };
  for (const name of COLLECTIONS) {
    if (!Array.isArray(state[name])) state[name] = [];
  }
  // Scalar settings must never be persisted as objects: the shipped system
  // page renders them directly and billing parses cny_to_usd_rate as a
  // decimal. Repair legacy/probe-written rows on every load.
  state.settings = state.settings.map(normalizeSettingRow);
  return state;
}

export type Timestamped<T> = Omit<T, "updated_at" | "id" | "created_at"> & { updated_at: string; id?: unknown; created_at?: unknown };
export function withTimestamps<T extends DomainRecord>(record: T, { create = false }: { create?: boolean } = {}): Timestamped<T> {
  const value: DomainRecord = { ...(record || {}) };
  const timestamp = nowIso();
  if (create && !value.id) value.id = makeId();
  if (create && !value.created_at) value.created_at = timestamp;
  value.updated_at = timestamp;
  return value as Timestamped<T>;
}

export function defaultUser(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  const value = withTimestamps<DomainRecord>({
    id: makeId("usr_"),
    username: "",
    email: "",
    role: "user",
    vendor_role: null,
    parent_vendor_id: null,
    agent_id: null,
    can_view_pool_accounts: false,
    permissions: [] as unknown[],
    status: "active",
    invited_by: null,
    invite_bound_at: null,
    free_until: null,
    discount_rate: "1.00",
    ...input,
  }, { create: true });
  value.permissions = Array.isArray(value.permissions) ? [...new Set(value.permissions)] : [];
  return value;
}

export function defaultGroup(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("grp_"),
    name: "默认组",
    description: null,
    is_default: false,
    vendor_assignable: true,
    cost_multiplier: "1.000",
    color: null,
    ...input,
  }, { create: true });
}

export function defaultClient(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("cli_"),
    owner_user_id: null,
    name: "",
    status: "pending",
    group_id: null,
    quota_usd: null,
    quota_5h_usd: 0,
    quota_7d_usd: 0,
    spend_usd: 0,
    last_used_at: null,
    deleted_at: null,
    ...input,
  }, { create: true });
}

export function defaultPlan(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("pln_"),
    name: "",
    type: "quota",
    subtype: "monthly",
    price: 0,
    currency: "CNY",
    quota_amount: 0,
    duration_days: 30,
    max_concurrent: 1,
    sort_order: 0,
    description: null,
    features: [],
    enabled: true,
    recommended: false,
    limit_5h_usd: null,
    limit_1d_usd: null,
    limit_7d_usd: null,
    limit_30d_usd: null,
    ...input,
  }, { create: true });
}

export function defaultSubscription(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("sub_"),
    user_id: null,
    plan_id: null,
    plan_type: "quota",
    status: "pending",
    balance: 0,
    amount: 0,
    currency: "CNY",
    started_at: null,
    expires_at: null,
    ended_at: null,
    ...input,
  }, { create: true });
}

export function defaultOrder(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("ord_"),
    out_trade_no: makeId("order_"),
    user_id: null,
    plan_id: null,
    amount: 0,
    currency: "CNY",
    pay_type: null,
    status: "pending",
    trade_no: null,
    paid_at: null,
    ...input,
  }, { create: true });
}

export function defaultLog(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("log_"),
    trace_id: makeId("trace_"),
    user_id: null,
    client_id: null,
    client_name: null,
    client_ip: null,
    created_at: nowIso(),
    request_model: null,
    status: "success",
    status_code: 200,
    latency_ms: null,
    first_token_ms: null,
    total_tokens: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    streaming: false,
    blocked: false,
    ip_allowlist_would_block: false,
    block_reason: null,
    block_source: null,
    billing_multiplier: null,
    billing_evaluation_failed: false,
    cost_official_usd: 0,
    spend_usd: 0,
    error_message: null,
    ...input,
  }, { create: true });
}

export function defaultUsage(input: DomainRecord = {}): DomainRecord & { updated_at: string } {
  return withTimestamps({
    id: makeId("use_"),
    user_id: null,
    client_id: null,
    client_name: null,
    account_id: null,
    oauth_account_id: null,
    model: null,
    request_model: null,
    billed_model: null,
    created_at: nowIso(),
    cost_official_usd: 0,
    spend_usd: 0,
    billing_multiplier: null,
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    total_tokens: 0,
    request_count: 1,
    status_code: 200,
    ...input,
  }, { create: true });
}

export type PublicUser = DomainRecord & { permissions: unknown[] };
export function publicUser(user: DomainRecord): PublicUser;
export function publicUser(user: null | undefined): null;
export function publicUser(user: DomainRecord | null | undefined): PublicUser | null;
export function publicUser(user: DomainRecord | null | undefined): PublicUser | null {
  if (!user) return null;
  const { password_hash: _passwordHash, password_salt: _passwordSalt, totp_secret_enc: _totpSecret, ...safe } = user;
  return { ...safe, permissions: Array.isArray(safe.permissions) ? [...safe.permissions] : [] };
}

// `/auth/me` is a deliberately smaller DTO than administrative user records.
// Keep local bookkeeping (updated_at, login_kinds, password metadata, etc.) out
// of the browser contract even when it exists in the persisted JSON state.
export function publicAuthUser(user: DomainRecord | null | undefined) {
  if (!user) return null;
  return {
    id: user.id ?? null,
    username: user.username ?? "",
    email: user.email ?? "",
    role: user.role ?? "user",
    vendor_role: user.vendor_role ?? null,
    parent_vendor_id: user.parent_vendor_id ?? null,
    can_view_pool_accounts: Boolean(user.can_view_pool_accounts),
    permissions: (Array.isArray(user.permissions) ? [...user.permissions] : []) as unknown[],
    status: user.status ?? "active",
    invited_by: user.invited_by ?? null,
    invite_bound_at: user.invite_bound_at ?? null,
    free_until: user.free_until ?? null,
    discount_rate: user.discount_rate ?? "1.00",
    created_at: user.created_at ?? null,
    account_policy_access: user.effective_account_policy_access ?? user.account_policy_access ?? "hidden",
    can_view_account_policy: Boolean(user.can_view_account_policy),
    can_edit_account_policy: Boolean(user.can_edit_account_policy),
    can_delegate_account_policy: Boolean(user.can_delegate_account_policy ?? user.account_policy_delegate),
    ...(user.totp_enabled === true ? { totp_enabled: true } : {}),
  };
}

export type PublicClient = DomainRecord & { used_usd: number };
// Array#map passes its numeric index as argument two; the original projection
// intentionally only interprets an actual array as usage rows.
export function publicClient(client: DomainRecord, usageRows?: unknown): PublicClient;
export function publicClient(client: null | undefined, usageRows?: unknown): null;
export function publicClient(client: DomainRecord | null | undefined, usageRows?: unknown): PublicClient | null;
export function publicClient(client: DomainRecord | null | undefined, usageRows: unknown = null): PublicClient | null {
  if (!client) return null;
  const { token_hash: _tokenHash, token_salt: _tokenSalt, token: _rawToken, token_prefix: prefix, token_preview: _preview, ...safe } = client;
  const stored = Number(safe.used_usd ?? safe.spend_usd ?? 0);
  let used = Number.isFinite(stored) ? stored : 0;
  if (Array.isArray(usageRows)) {
    const summed = (usageRows as (DomainRecord | null | undefined)[]).reduce((sum, row) => {
      if (!row || row.client_id !== client.id || row.blocked) return sum;
      const amount = Number(row.spend_usd ?? row.cost_usd ?? row.cost ?? row.cost_official_usd ?? 0);
      return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);
    if (summed > used) used = summed;
  }
  // Persist only a short prefix, never the full token. Legacy hash-only keys
  // have no recoverable preview and remain valid until explicitly rotated.
  const preview = typeof prefix === "string" && prefix.startsWith("sk-") && prefix.length > 3 ? `${prefix.slice(0, 10)}…` : null;
  return { ...safe, ...(preview ? { token_preview: preview } : {}), used_usd: Number.isFinite(used) ? used : 0 };
}

export function publicOAuthAccount(account: DomainRecord): DomainRecord;
export function publicOAuthAccount(account: null | undefined): null;
export function publicOAuthAccount(account: unknown): unknown;
export function publicOAuthAccount(account: unknown): unknown {
  if (!account) return null;
  const credential = /^(?:(?:access|refresh|oauth|session|api)[_-]?(?:access[_-]?)?(?:token|key)|(?:access|refresh|oauth|session|api)(?:Token|Key)|token|authorization|password|secret|credential(?:s)?)(?:[_-]?(?:enc|secret|hash))?$/i;
  const redact = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(redact);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).filter(([key]) => !credential.test(key)).map(([key, child]) => [key, redact(child)]));
  };
  // Retain observational fields (token counts, expiry and fingerprints) while
  // redacting both current and legacy credential encodings at every depth.
  return redact(account);
}
