import type { SeedRecord } from './seed-contracts.js';
interface CaptureView extends SeedRecord { items?: SeedRecord[]; accounts?: SeedRecord[]; buckets?: SeedRecord[]; usage_windows?: SeedRecord }
import { readFile } from "node:fs/promises";
import path from "node:path";
import { emptyState, ensureState } from "./schema.js";

/*
 * Build a local, credential-free state from the read-only endpoint captures.
 * The capture contains public DTOs only; token-like fields are filtered again
 * here so a copied snapshot can never turn into a credential store.
 */
const files = [
  "me", "groups", "vendors", "oauth", "logs", "usage", "policies",
  "disguise", "windows", "vendor-usage", "vendors-usage", "today", "capacity", "pool",
  "owners", "models", "dashboard",
];

// The archive endpoint was captured independently from the active account
// page. Keep these public DTOs in the seed so the archived-account route has
// the same initial rows even when the active capture contains no tombstones.
const archivedAccounts = [
  {
    id: "8d05ec17-0aec-4f64-bd13-bf666b990bf8",
    name: "C000006",
    email: "antonioluzon70@worldofmail.com",
    provider: "anthropic",
    auth_kind: "oauth",
    account_type: "max",
    health_status: "healthy",
    last_error: null,
    owner_user_id: "966978f8-e408-4092-b7cd-70e4ac97853d",
    owner_name: "wt015",
    created_at: "2026-10-16T11:26:18.648635+00:00",
    deleted_at: "2026-10-17T06:00:15.345923+00:00",
    last_used_at: "2026-10-16T16:23:45.616624+00:00",
    status: "archived",
  },
  {
    id: "65042633-0810-4ae7-8c7a-7bd6d2030c31",
    name: "C000011",
    email: "haliebyars73@purelymail.com",
    provider: "anthropic",
    auth_kind: "oauth",
    account_type: "max",
    health_status: "healthy",
    last_error: "upstream_stream_error",
    owner_user_id: "966978f8-e408-4092-b7cd-70e4ac97853d",
    owner_name: "wt015",
    created_at: "2026-10-16T09:53:06.956307+00:00",
    deleted_at: "2026-10-17T06:00:12.424561+00:00",
    last_used_at: "2026-10-16T16:25:24.856221+00:00",
    status: "archived",
  },
  {
    id: "e91ec649-5556-4d4a-b799-10ffb5a1e9a9",
    name: "C000013",
    email: "danielkim367@worldofmail.com",
    provider: "anthropic",
    auth_kind: "oauth",
    account_type: "max",
    health_status: "token_error",
    last_error: "OAuth refresh token is invalid or expired. The account has been disabled automatically. upstream=invalid_grant: account_on_hold",
    owner_user_id: "966978f8-e408-4092-b7cd-70e4ac97853d",
    owner_name: "wt015",
    created_at: "2026-10-16T06:24:45.12443+00:00",
    deleted_at: "2026-10-17T06:00:10.470364+00:00",
    last_used_at: "2026-10-16T12:27:33.480724+00:00",
    status: "archived",
  },
  {
    id: "2ae39f85-bd7b-4d97-88a4-d112c7baf1b1",
    name: "C000012",
    email: "cherylflores01@purelymail.com",
    provider: "anthropic",
    auth_kind: "oauth",
    account_type: "max",
    health_status: "healthy",
    last_error: null,
    owner_user_id: "966978f8-e408-4092-b7cd-70e4ac97853d",
    owner_name: "wt015",
    created_at: "2026-10-16T06:09:38.209165+00:00",
    deleted_at: "2026-10-17T06:00:08.48153+00:00",
    last_used_at: "2026-10-16T16:27:25.608486+00:00",
    status: "archived",
  },
  {
    id: "9d80640c-88b6-42c8-8fe3-d1f976fd8282",
    name: "E16 JKVKSn5krXXmLYojWzlfoNAfWRzjgAItj31YOIk5aIVWP7cn#ed6ee04c3c5",
    email: "soomromyounis758@gmail.com",
    provider: "anthropic",
    auth_kind: "oauth",
    account_type: "max",
    health_status: "failed",
    last_error: "Anthropic 400: Consumer Terms and Privacy Policy acceptance required",
    owner_user_id: "1ab6a0f7-7946-4266-8bc2-10b764c6311a",
    owner_name: "wt004",
    created_at: "2026-10-15T16:26:50.468179+00:00",
    deleted_at: "2026-10-15T16:40:11.092943+00:00",
    last_used_at: null,
    status: "archived",
  },
];

// Keep the same exact-key boundary as publicOAuthAccount.  Account DTOs use
// observational metadata such as token_revision and oauth_credential_kind;
// those must survive seeding while raw/encrypted credential fields do not.
const tokenKey = /^(?:(?:access|refresh|oauth|session|api)[_-]?(?:access[_-]?)?(?:token|key)|(?:access|refresh|oauth|session|api)(?:Token|Key)|token|authorization|password|secret|credential(?:s)?)(?:[_-]?(?:enc|secret|hash))?$/i;

function scrub<T>(value: T): T {
  if (Array.isArray(value)) return value.map(scrub) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !tokenKey.test(key))
    .map(([key, child]) => [key, scrub(child)])) as T;
}

async function readOptional(root: string, name: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path.join(root, `${name}.json`), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return null;
    throw error;
  }
}

function timestamped(record: SeedRecord, fallback: unknown) {
  const value = { ...record };
  value.created_at ??= fallback;
  value.updated_at ??= value.created_at;
  return value;
}

function accountRows(capture: CaptureView | null | undefined, windows: CaptureView | null | undefined) {
  const usageWindows = windows?.usage_windows || {};
  return (capture?.accounts || []).map((raw) => {
    const row = scrub(raw);
    // The account endpoint and usage-windows endpoint are separate captures;
    // keeping both lets the local detail and list views render the same fields.
    if (!row.usage_windows && usageWindows[row.id as string]) row.usage_windows = usageWindows[row.id as string];
    row.deleted_at ??= null;
    row.auth_kind ??= "oauth";
    row.provider ??= "anthropic";
    row.inference_backend ??= "native";
    row.group_ids = Array.isArray(row.group_ids) ? row.group_ids : (row.group_id ? [row.group_id] : []);
    return row;
  });
}

function usageRows(capture: CaptureView | null | undefined, userId: unknown) {
  return (capture?.buckets || []).map((row, index) => timestamped({
    id: `capture_usage_${index + 1}`,
    user_id: userId,
    client_id: row.client_id ?? null,
    client_name: row.client_name ?? null,
    model: row.model ?? null,
    created_at: row.t,
    request_count: Number(row.count ?? 0),
    input_tokens: Number(row.input_tokens ?? 0),
    output_tokens: Number(row.output_tokens ?? 0),
    cache_read_input_tokens: Number(row.cache_read ?? 0),
    cache_creation_input_tokens: Number(row.cache_write ?? 0),
    total_tokens: Number(row.tokens ?? 0),
    spend_usd: Number(row.cost ?? 0),
  }, row.t || new Date().toISOString()));
}

function logRows(capture: CaptureView | null | undefined, userId: unknown) {
  return (capture?.items || []).map((raw, index) => timestamped({
    ...scrub(raw),
    id: String(raw.id ?? `capture_log_${index + 1}`),
    user_id: userId,
    status_code: Number(raw.response_status ?? 200),
    request_model: raw.request_model ?? raw.billed_model ?? null,
    total_tokens: Number(raw.total_tokens ?? 0),
    input_tokens: Number(raw.input_tokens ?? 0),
    output_tokens: Number(raw.output_tokens ?? 0),
    cache_read_input_tokens: Number(raw.cache_read ?? 0),
    cache_creation_input_tokens: Number(raw.cache_write ?? 0),
    spend_usd: Number(raw.cost ?? 0),
  }, raw.created_at || new Date().toISOString()));
}

/**
 * Load a capture directory when `REPLICA_SNAPSHOT_DIR` is configured.
 * Returning null keeps normal development/tests on the empty local state.
 */
export async function loadReplicaSeed(directory: string | null | undefined) {
  if (!directory) return null;
  const captures = Object.fromEntries(await Promise.all(files.map(async (name) => [name, await readOptional(directory, name)]))) as Record<string, CaptureView | null | undefined>;
  if (!captures.oauth && !captures.vendors && !captures.me) return null;

  const state = emptyState();
  const me = scrub(captures.me || {});
  const adminId = me.id || "replica-admin";
  const generatedAt = me.created_at || new Date().toISOString();
  state.users.push(timestamped({
    id: adminId,
    username: me.username || "wutong_admin",
    email: me.email || "wutong_admin@supplier.com",
    role: "vendor",
    vendor_role: "admin",
    parent_vendor_id: null,
    can_view_pool_accounts: Boolean(me.can_view_pool_accounts),
    permissions: Array.isArray(me.permissions) ? me.permissions : [],
    status: me.status || "active",
    account_policy_access: me.account_policy_access || "hidden",
    can_view_account_policy: Boolean(me.can_view_account_policy),
    can_edit_account_policy: Boolean(me.can_edit_account_policy),
    can_delegate_account_policy: Boolean(me.can_delegate_account_policy),
  }, generatedAt));

  const vendors = (captures.vendors?.items || []).map((raw) => timestamped(scrub({
    ...raw,
    // Nested view-only fields are harmless, but the domain code only relies on
    // the scalar ownership and assignment fields below.
    groups: undefined,
    policy_templates: undefined,
  }), raw.created_at || generatedAt));
  state.vendors.push(...vendors);
  for (const vendor of vendors) {
    state.users.push(timestamped({
      id: vendor.id,
      username: vendor.username || "",
      email: vendor.email || "",
      role: "vendor",
      vendor_role: vendor.vendor_role || "standard",
      parent_vendor_id: vendor.parent_vendor_id || adminId,
      can_view_pool_accounts: Boolean(vendor.can_view_pool_accounts),
      permissions: [],
      status: vendor.status || "active",
      account_policy_access: vendor.effective_account_policy_access || vendor.account_policy_access || "hidden",
      account_policy_delegate: Boolean(vendor.account_policy_delegate),
    }, vendor.created_at || generatedAt));
  }

  state.groups.push(...(captures.groups?.items || []).map((raw) => timestamped(scrub(raw), raw.created_at || generatedAt)));
  state.oauthAccounts.push(...accountRows(captures.oauth, captures.windows));
  state.oauthAccounts.push(...archivedAccounts.map((raw) => timestamped(scrub(raw), raw.created_at || generatedAt)));
  state.logs.push(...logRows(captures.logs, adminId));
  state.usage.push(...usageRows(captures.usage, adminId));

  state.policyTemplates.push(...(captures.policies?.items || []).map((raw) => timestamped(scrub(raw), raw.created_at || generatedAt)));
  state.disguiseTemplates.push(...(captures.disguise?.items || []).map((raw) => timestamped(scrub(raw), generatedAt)));

  // These summaries are consumed by the vendor-usage view. They are stored as
  // a read-only setting because no raw account credentials are needed for them.
  state.settings.push(timestamped({
    id: "capture_replica_summaries",
    key: "replica_summaries",
    owner_user_id: adminId,
    value: scrub({
      today: captures.today,
      capacity: captures.capacity,
      pool: captures.pool,
      vendor_usage: captures["vendor-usage"],
      vendors_usage: captures["vendors-usage"],
      windows: captures.windows,
      owners: captures.owners,
      models: captures.models,
      dashboard: captures.dashboard,
      usage: captures.usage,
      logs: captures.logs,
      vendors: captures.vendors,
    }),
  }, generatedAt));
  return ensureState(state);
}

export default loadReplicaSeed;
