import { getSecret, type SecretEnvironment } from './secrets.js';
import type { SeedRecord, DevelopmentProfile, DevelopmentState, DevelopmentStore, SeedOptions, SeedAccountResult } from './seed-contracts.js';
import { defaultUser } from "./schema.js";
import { hashPassword, verifyPassword } from "../services/backend-service.js";

// These are local reconstruction fixtures, not recovered target credentials.
// The roles themselves come from the target's captured role predicates.
export const PRODUCTION_ADMIN_USERNAME = "sys_wutong";

export const DEVELOPMENT_ACCOUNT_PROFILES: ReadonlyArray<Readonly<DevelopmentProfile>> = Object.freeze(([
  {
    key: "admin", id: "1c5c8bc8-049f-42d6-81c4-0f922318ef82", label: "管理员控制台",
    identifier: "admin@local.test", password: "LocalAdmin@2026",
    role: "admin", vendor_role: null, login_kind: "admin",
    login_path: "/admin-login", console_path: "/admin",
  },
  {
    key: "vendor-agent", id: "7655a2d6-9d6f-4da0-b5bb-69bdb308b4f5", label: "总代理控制台",
    identifier: "vendor-agent@local.test", password: "LocalVendorAgent@2026",
    role: "vendor", vendor_role: "agent", login_kind: "admin",
    login_path: "/admin-login", console_path: "/admin/vendors",
  },
  {
    key: "vendor-admin", id: "028c8720-c807-432a-9c45-0806d33fcd63", label: "供应商管理员控制台",
    identifier: "vendor-admin@local.test", password: "LocalVendorAdmin@2026",
    role: "vendor", vendor_role: "admin", agent_profile: "vendor-agent", login_kind: "admin",
    login_path: "/admin-login", console_path: "/admin/accounts",
  },
  {
    key: "vendor", id: "f149dfb3-1903-4372-9d18-65d00d692f2f", label: "供应商控制台",
    identifier: "vendor@local.test", password: "LocalVendor@2026",
    role: "vendor", vendor_role: "standard", parent_profile: "vendor-admin", agent_profile: "vendor-agent", login_kind: "admin",
    login_path: "/admin-login", console_path: "/admin/accounts",
  },
  {
    key: "viewer", id: "00eb8fbc-a720-4390-8f6f-72647be33ec3", label: "账号观察员控制台",
    identifier: "viewer@local.test", password: "LocalViewer@2026",
    role: "account_viewer", vendor_role: null, login_kind: "user",
    login_path: "/auth", console_path: "/admin/accounts",
  },
  {
    key: "user", id: "46a7fc84-11fe-4802-98da-8515437572f2", label: "用户控制台",
    identifier: "user@local.test", password: "LocalUser@2026",
    role: "user", vendor_role: null, login_kind: "user",
    login_path: "/auth", console_path: "/",
  },
] as DevelopmentProfile[]).map(Object.freeze)) as ReadonlyArray<Readonly<DevelopmentProfile>>;

const PROFILES_BY_KEY = new Map(DEVELOPMENT_ACCOUNT_PROFILES.map((profile) => [profile.key, profile]));
const normalizedIdentity = (value: unknown) => String(value ?? "").trim().toLowerCase();
const enabledFlag = (value: unknown) => String(value ?? "").trim().toLowerCase() === "true";

export function developmentAccountsPolicy(env: SecretEnvironment = process.env) {
  if (!enabledFlag(env.ENABLE_DEVELOPMENT_ACCOUNTS)) {
    return { enabled: false, reason: "explicit_enable_required" };
  }
  if (String(env.NODE_ENV ?? "development").trim().toLowerCase() === "production"
      && !enabledFlag(env.ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION)) {
    return { enabled: false, reason: "production_disabled" };
  }
  return { enabled: true, reason: "explicitly_enabled" };
}

function identityMatches(record: SeedRecord | null | undefined, identifier: unknown) {
  const expected = normalizedIdentity(identifier);
  return normalizedIdentity(record?.username) === expected || normalizedIdentity(record?.email) === expected;
}

function ownsProfile(record: SeedRecord | null | undefined, profile: DevelopmentProfile) {
  return record?.id === profile.id && record.development_account_profile === profile.key;
}

function baseResult(profile: DevelopmentProfile) {
  return {
    profile: profile.key,
    label: profile.label,
    identifier: profile.identifier,
    expected_role: profile.role,
    expected_vendor_role: profile.vendor_role,
    login_kind: profile.login_kind,
    login_path: profile.login_path,
    console_path: profile.console_path,
  };
}

function conflictsFor(state: DevelopmentState, profile: DevelopmentProfile) {
  const conflicts = [];
  for (const collection of ["users", "vendors"] as const) {
    for (const record of state[collection]) {
      if (ownsProfile(record, profile)) continue;
      if (record.id === profile.id || identityMatches(record, profile.identifier)) {
        conflicts.push({
          collection,
          id: record.id ?? null,
          code: record.id === profile.id ? "reserved_id_in_use" : "identifier_in_use",
        });
      }
    }
  }
  return conflicts;
}

function expectedParentId(profile: DevelopmentProfile) {
  return profile.parent_profile ? PROFILES_BY_KEY.get(profile.parent_profile!)!.id : null;
}

function expectedAgentId(profile: DevelopmentProfile) {
  return profile.agent_profile ? PROFILES_BY_KEY.get(profile.agent_profile!)!.id : null;
}

async function existingResult(profile: DevelopmentProfile, user: SeedRecord) {
  return {
    ...baseResult(profile),
    status: "existing",
    user_id: user.id,
    actual_identifier: user.email || user.username || null,
    actual_role: user.role,
    actual_vendor_role: user.vendor_role ?? null,
    actual_status: user.status ?? null,
    parent_vendor_id: user.parent_vendor_id ?? null,
    agent_id: user.agent_id ?? null,
    role_matches: user.role === profile.role && (user.vendor_role ?? null) === profile.vendor_role,
    parent_matches: (user.parent_vendor_id ?? null) === expectedParentId(profile),
    agent_matches: (user.agent_id ?? null) === expectedAgentId(profile),
    identifier_matches: identityMatches(user, profile.identifier),
    password_matches: await verifyPassword(profile.password, user.password_hash),
    login_kind_enabled: Array.isArray(user.login_kinds) && user.login_kinds.includes(profile.login_kind),
    vendor_projection_created: false,
  };
}

/**
 * Add the six target-defined console roles to an explicitly enabled local
 * store. This only creates missing fixture records; existing users, passwords,
 * permissions, roles and status are never reconciled or reset.
 *
 * Users are the login source. The current HTTP vendor APIs additionally use a
 * vendors read model, so newly created supplier fixtures share an id and hash
 * across both collections. Both inserts and identity checks are atomic.
 *
 * Nothing contacts or creates accounts on the target website. Return values
 * intentionally omit passwords/hashes and are safe for a local startup log.
 */
function productionAdminPolicy(env: SecretEnvironment = process.env) {
  return String(env.NODE_ENV ?? "").trim().toLowerCase() === "production"
    && !enabledFlag(env.ENABLE_DEVELOPMENT_ACCOUNTS);
}

/**
 * Production starts with one platform administrator. Supplier, agent, viewer
 * and end-user accounts are created later by their respective parent roles.
 * An existing login is left untouched so a redeploy cannot add or reset it.
 */
export async function initializeProductionAdmin(input: unknown, { env = process.env }: SeedOptions = {}) {
  if (!productionAdminPolicy(env)) return { enabled: false, created: 0, existing: 0 };
  const store = input as DevelopmentStore | null | undefined;
  if (!store || typeof store.init !== "function" || typeof store.transact !== "function") {
    throw new TypeError("initializeProductionAdmin requires a transactional store");
  }
  await store.init();
  return store.transact(async (state) => {
    const username = normalizedIdentity(PRODUCTION_ADMIN_USERNAME);
    const existing = state.users.find((record) => normalizedIdentity(record?.username) === username || normalizedIdentity(record?.email) === username);
    if (existing || state.users.length > 0) return { enabled: true, created: 0, existing: state.users.length };
    const password = getSecret("BOOTSTRAP_ADMIN_PASSWORD", { env, required: true })!;
    const user = defaultUser({
      id: "a1242cdd-4f7c-48a3-8216-e75128a0b8f7",
      username: PRODUCTION_ADMIN_USERNAME,
      email: `${PRODUCTION_ADMIN_USERNAME}@local.test`,
      role: "admin",
      vendor_role: null,
      login_kinds: ["admin"],
      password_hash: await hashPassword(password),
      production_bootstrap_admin: true,
    });
    state.users.push(user);
    return { enabled: true, created: 1, existing: 0 };
  });
}

export async function initializeDevelopmentAccounts(input: unknown, { env = process.env }: SeedOptions = {}) {
  const policy = developmentAccountsPolicy(env);
  const empty = { ...policy, created: 0, existing: 0, conflicts: 0, blocked: 0, vendor_projections_created: 0, accounts: [] };
  if (!policy.enabled) return empty;
  const store = input as DevelopmentStore | null | undefined;
  if (!store || typeof store.init !== "function" || typeof store.transact !== "function") {
    throw new TypeError("initializeDevelopmentAccounts requires a transactional store");
  }

  await store.init();
  return store.transact(async (state) => {
    const accounts: SeedAccountResult[] = [];
    for (const profile of DEVELOPMENT_ACCOUNT_PROFILES) {
      const conflicts = conflictsFor(state, profile);
      if (conflicts.length > 0) {
        accounts.push({ ...baseResult(profile), status: "conflict", conflicts });
        continue;
      }

      const existing = state.users.find((record) => ownsProfile(record, profile));
      const vendorProjection = state.vendors.find((record) => ownsProfile(record, profile));
      if (existing) {
        const result = await existingResult(profile, existing);
        // Reconstructing a missing local read model is additive, not a reset.
        // Do not do it if the identity/role/parent was subsequently changed.
        if (profile.role === "vendor" && !vendorProjection
            && result.role_matches && result.parent_matches && result.agent_matches && result.identifier_matches) {
          state.vendors.push(structuredClone(existing));
          result.vendor_projection_created = true;
        }
        accounts.push(result);
        continue;
      }
      if (vendorProjection) {
        // An orphan may represent an intentionally deleted or migrated login.
        // Never silently reintroduce the fixture password in that case.
        accounts.push({ ...baseResult(profile), status: "conflict", conflicts: [{
          collection: "vendors", id: vendorProjection.id, code: "orphan_vendor_projection",
        }] });
        continue;
      }

      if (profile.parent_profile) {
        const parent = state.users.find((record) => ownsProfile(record, PROFILES_BY_KEY.get(profile.parent_profile!)!));
        const parentReady = parent && parent.role === "vendor" && parent.vendor_role === "admin"
          && parent.status === "active" && identityMatches(parent, PROFILES_BY_KEY.get(profile.parent_profile!)!.identifier);
        if (!parentReady) {
          accounts.push({ ...baseResult(profile), status: "blocked", reason: "parent_vendor_admin_unavailable" });
          continue;
        }
      }
      if (profile.agent_profile) {
        const agent = state.users.find((record) => ownsProfile(record, PROFILES_BY_KEY.get(profile.agent_profile!)!));
        const agentReady = agent && agent.role === "vendor" && agent.vendor_role === "agent"
          && agent.status === "active" && identityMatches(agent, PROFILES_BY_KEY.get(profile.agent_profile!)!.identifier);
        if (!agentReady) {
          accounts.push({ ...baseResult(profile), status: "blocked", reason: "vendor_agent_unavailable" });
          continue;
        }
      }

      const user = defaultUser({
        id: profile.id,
        username: profile.identifier,
        email: profile.identifier,
        role: profile.role,
        vendor_role: profile.vendor_role,
        parent_vendor_id: expectedParentId(profile),
        agent_id: expectedAgentId(profile),
        login_kinds: [profile.login_kind],
        password_hash: await hashPassword(profile.password),
        development_account_profile: profile.key,
        ...(profile.role === "vendor" ? {
          group_ids: state.groups.filter((group) => group.is_default && group.vendor_assignable !== false).map((group) => group.id),
          policy_template_ids: [],
          account_policy_access: "hidden",
          account_policy_delegate: false,
        } : {}),
      });
      state.users.push(user);
      if (profile.role === "vendor") state.vendors.push(structuredClone(user));
      accounts.push({
        ...(await existingResult(profile, user)),
        status: "created",
        vendor_projection_created: profile.role === "vendor",
      });
    }
    const count = (status: string) => accounts.filter((account) => account.status === status).length;
    return {
      ...policy,
      created: count("created"),
      existing: count("existing"),
      conflicts: count("conflict"),
      blocked: count("blocked"),
      vendor_projections_created: accounts.filter((account) => account.vendor_projection_created).length,
      accounts,
    };
  });
}
