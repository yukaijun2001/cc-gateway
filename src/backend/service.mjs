import { createHash, randomBytes, randomInt, randomUUID, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { isIP } from "node:net";
import {
  defaultClient,
  defaultGroup,
  defaultLog,
  defaultUsage,
  defaultUser,
  makeId,
  nowIso,
  publicClient,
  publicOAuthAccount,
  publicUser,
  withTimestamps,
  isClaudeProvider,
  isClaudeOAuthAccount,
  isClaudeInferenceBackend,
  isSupportedClaudeAccount,
  normalizeClaudeProvider,
} from "./schema.mjs";
import { consoleLog, usageIdentity } from "./console-data.mjs";
import { kafkaPublishEvent } from "./integrations.mjs";
import { readSmtpConfig, sendSmtpMail } from "./smtp.mjs";
import { probeProxy } from "./proxy-transport.mjs";
import { importClaudeOAuthToken, hasCredentialInput, rejectCredentialMutation, OAuthTokenImportError } from "./oauth-token-import.mjs";
import { BillingService } from "./billing-service.mjs";
import { normalizeIp } from "./ip-allowlist.mjs";
import { checkLicenseCapacity, assertLicenseCapacityInState } from "./license-service.mjs";

const scrypt = promisify(nodeScrypt);
const PASSWORD_KEYLEN = 64;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_TTL_MS = 10 * 60 * 1000;
// A resend cooldown prevents the public endpoint from being used as an
// unbounded mail/SMS trigger.  Keep it configurable for deployments and
// deterministic tests, while retaining a safe default in production.
const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;
const VERIFICATION_MAX_ATTEMPTS = 5;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 1000;

export class BackendError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function fail(status, code, message, details) {
  throw new BackendError(status, code, message, details);
}

function assertCapacityInState(state, kind, capacity, additional = 1) {
  if (!capacity?.enforced) return;
  try {
    assertLicenseCapacityInState(state, kind, capacity.limit, additional);
  } catch (cause) {
    if (cause?.code === "license_limit_exceeded") {
      fail(402, cause.code, cause.message);
    }
    throw cause;
  }
}

function consumesLicenseSlot(kind, record) {
  if (kind === "users") return !record?.deleted_at && !["banned", "suspended", "disabled", "deleted", "inactive"].includes(String(record?.status || "active").toLowerCase());
  if (kind === "accounts") return record?.status !== "archived" && !record?.deleted_at;
  return false;
}

function assertOAuthMetadata(input) {
  try { rejectCredentialMutation(input); }
  catch (cause) {
    if (cause instanceof OAuthTokenImportError) fail(cause.status, cause.code, cause.message);
    throw cause;
  }
}

function iso(clock) {
  return new Date(clock()).toISOString();
}

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asInt(value, fallback = 0) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function hashToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export async function hashPassword(password, { allowShort = false } = {}) {
  if (typeof password !== "string" || ((!allowShort && password.length < MIN_PASSWORD_LENGTH)) || password.length > MAX_PASSWORD_LENGTH) {
    fail(400, "invalid_password", `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`);
  }
  const salt = randomBytes(16);
  const digest = await scrypt(password, salt, PASSWORD_KEYLEN);
  return `scrypt$${salt.toString("base64url")}$${Buffer.from(digest).toString("base64url")}`;
}

export async function verifyPassword(password, encoded) {
  if (typeof password !== "string" || typeof encoded !== "string") return false;
  // Older reconstruction snapshots used a plain SHA-256 digest.  Accept it
  // only as a one-time migration path; new records always use scrypt below.
  if (/^[0-9a-f]{64}$/i.test(encoded)) {
    const legacy = createHash("sha256").update(password).digest("hex");
    return timingSafeEqual(Buffer.from(legacy, "hex"), Buffer.from(encoded, "hex"));
  }
  const [, saltPart, digestPart] = encoded.split("$");
  if (!saltPart || !digestPart) return false;
  try {
    const expected = Buffer.from(digestPart, "base64url");
    const actual = Buffer.from(await scrypt(password, Buffer.from(saltPart, "base64url"), expected.length));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function clone(value) {
  return value == null ? value : structuredClone(value);
}

function pageArgs(options = {}) {
  const page = Math.max(1, asInt(options.page, 1));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, asInt(options.limit, DEFAULT_PAGE_SIZE)));
  return { page, limit, offset: (page - 1) * limit };
}

function sortRecords(records, sortBy, direction = "asc") {
  if (!sortBy) return records;
  const sign = direction === "desc" ? -1 : 1;
  return records.sort((left, right) => {
    const a = left?.[sortBy] ?? "";
    const b = right?.[sortBy] ?? "";
    if (a === b) return 0;
    return (a < b ? -1 : 1) * sign;
  });
}

function isAdmin(user) { return user?.role === "admin"; }
function isVendor(user) { return user?.role === "vendor"; }
function isVendorAdmin(user) { return isVendor(user) && user.vendor_role === "admin"; }
function canManageUsers(user) { return isAdmin(user); }
function canManageVendors(user) { return isAdmin(user) || isVendorAdmin(user); }
function isAccountPoolObserver(user) {
  return !isAdmin(user) && !isVendor(user) && (user?.role === "account_viewer" || user?.permissions?.includes?.("account_pool_view") === true);
}
function canManageAccounts(user) { return isAdmin(user) || isVendor(user) || isAccountPoolObserver(user); }
function isClaudeAccount(account) { return isSupportedClaudeAccount(account); }
function assertClaudeAccount(account) { if (!isClaudeAccount(account)) fail(404, "oauth_account_not_found", "OAuth account not found"); }

function assertAuthenticated(user) {
  if (!user) fail(401, "unauthorized", "Authentication required");
}

function assertAdmin(user) {
  assertAuthenticated(user);
  if (!isAdmin(user)) fail(403, "forbidden", "Platform administrator role required");
}

function assertVendorOrAdmin(user) {
  assertAuthenticated(user);
  if (!isAdmin(user) && !isVendor(user)) fail(403, "forbidden", "Administrator or vendor role required");
}

function assertVendorManager(user) {
  assertAuthenticated(user);
  if (!canManageVendors(user)) fail(403, "forbidden", "仅平台管理员或供应商管理员可以管理供应商");
}

function safeText(value, fallback = "") {
  return value == null ? fallback : String(value).trim();
}

function identityKey(value) {
  return safeText(value).toLocaleLowerCase("en-US");
}

function hasIdentityConflict(users, { email = "", username = "" } = {}, excludeId = null) {
  const emailKey = identityKey(email);
  const usernameKey = identityKey(username);
  return users.some((item) => {
    if (excludeId && item.id === excludeId) return false;
    return (emailKey && identityKey(item.email) === emailKey) ||
      (usernameKey && identityKey(item.username) === usernameKey);
  });
}

function normalizeFeatures(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return safeText(value).split(",").map((item) => item.trim()).filter(Boolean);
}

function normalizeAllowedIps(value) {
  if (!Array.isArray(value)) fail(400, "invalid_allowed_ips", "Allowed IPs must be an array");
  if (value.length > 256) fail(400, "invalid_allowed_ips", "At most 256 IP addresses or networks are allowed");
  const normalized = [];
  for (const raw of value) {
    if (typeof raw !== "string" || !raw.trim()) fail(400, "invalid_allowed_ips", "Every allowed IP must be a non-empty string");
    const item = raw.trim();
    const parts = item.split("/");
    if (parts.length > 2 || ![4, 6].includes(isIP(parts[0]))) fail(400, "invalid_allowed_ips", `Invalid IP address or CIDR: ${item}`);
    if (parts.length === 2) {
      if (!/^\d+$/.test(parts[1])) fail(400, "invalid_allowed_ips", `Invalid CIDR prefix: ${item}`);
      const prefix = Number(parts[1]);
      const max = isIP(parts[0]) === 4 ? 32 : 128;
      if (prefix < 0 || prefix > max) fail(400, "invalid_allowed_ips", `CIDR prefix is out of range: ${item}`);
    }
    if (!normalized.includes(item)) normalized.push(item);
  }
  return normalized;
}

function normalizeAllowlist(mode, ips) {
  if (!new Set(["off", "monitor", "enforce"]).has(mode)) fail(400, "invalid_ip_allowlist_mode", "IP allowlist mode must be off, monitor, or enforce");
  if (mode !== "off" && ips.length === 0) fail(400, "empty_ip_allowlist", "At least one IP or network is required when the allowlist is enabled");
  return { ip_allowlist_mode: mode, allowed_ips: ips };
}

/**
 * Domain service used by the local HTTP adapter.  No method performs an
 * upstream request; OAuth/proxy methods model local state and explicitly mark
 * network actions as offline.
 */
export class BackendService {
  constructor(store, { env = process.env, clock = () => Date.now(), sessionTtlMs = DEFAULT_SESSION_TTL_MS } = {}) {
    this.store = store;
    this.env = env;
    this.clock = clock;
    this.sessionTtlMs = sessionTtlMs;
    this.billingDomain = new BillingService(store, { env, clock, fail });
  }

  async #hashPassword(password) {
    const value = String(password ?? "");
    const allowShort = this.env.NODE_ENV !== "production" || this.env.ALLOW_INSECURE_TEST_CREDENTIALS === "true";
    return hashPassword(value, { allowShort: allowShort && value === "admin" });
  }

  async init() {
    await this.store.init();
    await this.#seedConfiguredUsers();
    await this.#ensureDefaultGroup();
    return this;
  }

  async #seedConfiguredUsers() {
    const profiles = [
      {
        kind: "admin",
        identifier: this.env.OFFLINE_ADMIN_IDENTIFIER,
        username: this.env.OFFLINE_ADMIN_USERNAME,
        password: this.env.OFFLINE_ADMIN_PASSWORD,
        email: this.env.OFFLINE_ADMIN_EMAIL,
        id: this.env.OFFLINE_ADMIN_ID,
        role: this.env.OFFLINE_ADMIN_ROLE || "vendor",
        vendor_role: this.env.OFFLINE_VENDOR_ROLE || (this.env.OFFLINE_ADMIN_ROLE === "vendor" ? "standard" : null),
      },
      {
        kind: "user",
        identifier: this.env.OFFLINE_USER_IDENTIFIER,
        password: this.env.OFFLINE_USER_PASSWORD,
        email: this.env.OFFLINE_USER_EMAIL,
        id: this.env.OFFLINE_USER_ID,
        role: this.env.OFFLINE_USER_ROLE || "user",
        vendor_role: null,
      },
    ];
    for (const profile of profiles) {
      if (!profile.identifier || !profile.password) continue;
      const username = String(profile.username || profile.identifier);
      const identifier = String(profile.identifier);
      const email = String(profile.email || (identifier.includes("@") ? identifier : ""));
      const existing = (await this.store.find("users", (item) =>
        item.username === username || (email && item.email === email) || (profile.id && item.id === profile.id)))[0];
      if (existing) {
        // Local/offline bootstrap credentials are configuration fixtures.  A
        // state file can outlive a previous test run (or an older fixture
        // password), so keep the configured credential usable after restart.
        // Never perform this synchronization in production: deployed users
        // must be changed through an explicit account-management operation.
        const syncConfiguredCredential = this.env.NODE_ENV !== "production" || this.env.RESET_OFFLINE_CREDENTIALS === "true";
        const passwordMatches = await verifyPassword(String(profile.password), existing.password_hash);
        const loginKinds = Array.isArray(existing.login_kinds) ? existing.login_kinds : [];
        const loginKindMissing = loginKinds.length > 0 && !loginKinds.includes(profile.kind);
        if (syncConfiguredCredential) {
          const patch = {};
          if (!passwordMatches) patch.password_hash = await this.#hashPassword(String(profile.password));
          if (loginKindMissing) patch.login_kinds = [...loginKinds, profile.kind];
          if (existing.username !== username) patch.username = username;
          if (email && existing.email !== email) patch.email = email;
          if (existing.role !== profile.role) patch.role = profile.role;
          if (existing.vendor_role !== profile.vendor_role) patch.vendor_role = profile.vendor_role;
          if (Object.keys(patch).length) {
            await this.store.update("users", existing.id, (item) => ({ ...item, ...patch }));
          }
        }
        continue;
      }
      const passwordHash = await this.#hashPassword(String(profile.password));
      const user = defaultUser({
        ...(profile.id ? { id: profile.id } : {}),
        username,
        email,
        role: profile.role,
        vendor_role: profile.vendor_role,
        login_kinds: [profile.kind],
        password_hash: passwordHash,
        can_view_pool_accounts: this.env.OFFLINE_CAN_VIEW_POOL_ACCOUNTS === "true",
        permissions: [],
        status: "active",
      });
      await this.store.insert("users", user);
    }
  }

  async #ensureDefaultGroup() {
    const groups = await this.store.collection("groups");
    // Target-backed app startup seeds its captured catalog after service init.
    // Existing non-default groups are also authoritative; do not add a second one.
    if (this.env.REPLICA_SNAPSHOT_DIR || this.env.REPLICA_CATALOG_DEFAULTS === "true" || groups.length > 0) return;
    await this.store.insert("groups", defaultGroup({
      name: "默认组",
      is_default: true,
      vendor_assignable: true,
    }));
  }

  // ---- Generic repository façade --------------------------------------

  async listCollection(name, options = {}) {
    const records = await this.store.collection(name);
    const { page, limit, offset } = pageArgs(options);
    let filtered = name === "oauthAccounts" ? records.filter(isClaudeAccount) : records;
    if (typeof options.filter === "function") filtered = filtered.filter(options.filter);
    if (options.query) {
      const query = String(options.query).toLowerCase();
      filtered = filtered.filter((record) => JSON.stringify(record).toLowerCase().includes(query));
    }
    sortRecords(filtered, options.sortBy, options.direction);
    const total = filtered.length;
    const items = filtered.slice(offset, offset + limit);
    return { items: clone(name === "oauthAccounts" ? items.map(publicOAuthAccount) : items), total, page, limit };
  }

  async createCollection(name, record, { actor = null, auditAction = `create_${name}` } = {}) {
    if (name === "oauthAccounts") {
      const provider = record?.provider ?? "anthropic";
      if (!isClaudeProvider(provider)) fail(400, "unsupported_provider", "Only Claude/Anthropic provider accounts are supported", { provider: String(provider) });
      if (record?.auth_kind != null && !isClaudeOAuthAccount(record.auth_kind)) fail(400, "unsupported_auth_kind", "Only OAuth authentication is supported");
      if (record?.inference_backend != null && !isClaudeInferenceBackend(record.inference_backend)) fail(400, "unsupported_inference_backend", "Claude runtime must be native or docker");
      assertOAuthMetadata(record);
      record = { ...record, provider: normalizeClaudeProvider(provider), auth_kind: "oauth", inference_backend: record.inference_backend ?? "native" };
    }
    const capacityKind = name === "oauthAccounts" ? "accounts" : ["users", "vendors"].includes(name) ? "users" : null;
    const capacity = capacityKind ? await checkLicenseCapacity(this.store, capacityKind, 0) : null;
    if (capacity?.enforced && capacity.reason !== "active" && capacity.reason !== "license_limit_exceeded") fail(402, capacity.reason || "license_invalid", "A valid application license is required");
    if (capacity?.enforced) {
      const inserted = await this.store.transact(async state => {
        assertCapacityInState(state, capacityKind, capacity, 1);
        const item = withTimestamps({ ...record }, { create: true });
        state[name].push(structuredClone(item));
        return item;
      });
      await this.#audit(actor, auditAction, name, inserted.id, { fields: Object.keys(record || {}) });
      return clone(name === "oauthAccounts" ? publicOAuthAccount(inserted) : inserted);
    }
    const inserted = await this.store.insert(name, withTimestamps({ ...record }, { create: true }));
    await this.#audit(actor, auditAction, name, inserted.id, { fields: Object.keys(record || {}) });
    return clone(name === "oauthAccounts" ? publicOAuthAccount(inserted) : inserted);
  }

  async updateCollection(name, id, patch, { actor = null, auditAction = `update_${name}` } = {}) {
    if (name === "oauthAccounts") assertOAuthMetadata(patch);
    if (name === "oauthAccounts") {
      if (Object.hasOwn(patch || {}, "provider") && !isClaudeProvider(patch.provider)) fail(400, "unsupported_provider", "Only Claude/Anthropic provider accounts are supported", { provider: String(patch.provider) });
      if (Object.hasOwn(patch || {}, "auth_kind") && !isClaudeOAuthAccount(patch.auth_kind)) fail(400, "unsupported_auth_kind", "Only OAuth authentication is supported");
      if (Object.hasOwn(patch || {}, "inference_backend") && !isClaudeInferenceBackend(patch.inference_backend)) fail(400, "unsupported_inference_backend", "Claude runtime must be native or docker");
      patch = { ...patch, provider: normalizeClaudeProvider(patch?.provider), auth_kind: "oauth", inference_backend: patch?.inference_backend ?? "native" };
    }
    const capacityKind = name === "oauthAccounts" ? "accounts" : name === "users" ? "users" : null;
    const capacity = capacityKind ? await checkLicenseCapacity(this.store, capacityKind, 0) : null;
    const updated = await this.store.transact((state) => {
      const rows = state[name] || [];
      const index = rows.findIndex((item) => item.id === id);
      if (index < 0) fail(404, name === "oauthAccounts" ? "oauth_account_not_found" : "not_found", "Resource not found");
      const before = rows[index];
      if (name === "oauthAccounts") assertClaudeAccount(before);
      const next = withTimestamps({ ...before, ...clone(patch) });
      if (capacityKind && !consumesLicenseSlot(capacityKind, before) && consumesLicenseSlot(capacityKind, next) && capacity?.enforced) {
        if (!["active", "license_limit_exceeded"].includes(capacity.reason)) {
          fail(402, capacity.reason || "license_invalid", "A valid application license is required");
        }
        assertCapacityInState(state, capacityKind, capacity, 1);
      }
      rows[index] = next;
      return structuredClone(next);
    });
    await this.#audit(actor, auditAction, name, id, { fields: Object.keys(patch || {}) });
    return clone(name === "oauthAccounts" ? publicOAuthAccount(updated) : updated);
  }

  async deleteCollection(name, id, { actor = null, auditAction = `delete_${name}` } = {}) {
    if (name === "oauthAccounts") {
      const current = await this.store.get(name, id);
      if (!current) fail(404, "oauth_account_not_found", "OAuth account not found");
      assertClaudeAccount(current);
    }
    const removed = await this.store.remove(name, id);
    await this.#audit(actor, auditAction, name, id);
    return clone(name === "oauthAccounts" ? publicOAuthAccount(removed) : removed);
  }

  // ---- Authentication and sessions ------------------------------------

  async login({ identifier, password, kind = "user" } = {}) {
    const supplied = identityKey(identifier);
    const users = await this.store.find("users", (item) =>
      item.status === "active" && !item.deleted_at &&
      (identityKey(item.username) === supplied || (item.email && identityKey(item.email) === supplied)) &&
      (!Array.isArray(item.login_kinds) || item.login_kinds.includes(kind)));
    const user = users[0];
    if (!user || !(await verifyPassword(String(password ?? ""), user.password_hash))) {
      fail(401, "invalid_credentials", "Invalid credentials");
    }
    if (/^[0-9a-f]{64}$/i.test(user.password_hash || "")) {
      const upgradedHash = await this.#hashPassword(String(password));
      await this.store.update("users", user.id, (item) => ({ ...item, password_hash: upgradedHash }));
    }
    const token = await this.createSession(user.id);
    return { accessToken: token, user: publicUser(user) };
  }

  /**
   * Create a one-time email verification challenge.  Raw codes never enter
   * the persistent state; test callers may request the code explicitly so
   * contract tests remain deterministic without weakening production output.
   */
  async issueEmailVerification(email, { exposeCode = false, ttlMs = VERIFICATION_TTL_MS, enforceCooldown = false } = {}) {
    const normalizedEmail = safeText(email).toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) fail(400, "invalid_email", "A valid email is required");
    const code = this.env.NODE_ENV === "test" ? "000000" : String(randomInt(100000, 1000000));
    const issuedAt = this.clock();
    const challenge = withTimestamps({
      id: makeId("verify_"),
      email: normalizedEmail,
      code_hash: hashToken(code),
      token_hash: null,
      attempts: 0,
      max_attempts: VERIFICATION_MAX_ATTEMPTS,
      issued_at: new Date(issuedAt).toISOString(),
      expires_at: new Date(issuedAt + ttlMs).toISOString(),
      verified_at: null,
      consumed_at: null,
    }, { create: true });
    const cooldownMs = this.#verificationCooldownMs();
    // Keep the challenge collection bounded.  A verified challenge remains
    // until its short-lived registration token is consumed/expired; all
    // other consumed or expired records can be removed immediately.
    await this.store.transact((state) => {
      state.verificationChallenges = state.verificationChallenges.filter((item) => {
        const tokenExpiresAt = Date.parse(item.token_expires_at || "");
        if (item.token_hash && !item.token_consumed_at && Number.isFinite(tokenExpiresAt) && tokenExpiresAt > issuedAt) return true;
        const expiresAt = Date.parse(item.expires_at || "");
        return !item.consumed_at && Number.isFinite(expiresAt) && expiresAt > issuedAt;
      });
      if (enforceCooldown) {
        const recent = state.verificationChallenges
          .filter((item) => item.email === normalizedEmail)
          .sort((a, b) => Date.parse(b.issued_at || "") - Date.parse(a.issued_at || ""))[0];
        const recentIssuedAt = recent ? Date.parse(recent.issued_at || "") : NaN;
        if (recent && Number.isFinite(recentIssuedAt) && recentIssuedAt + cooldownMs > issuedAt) {
          const retryAfter = Math.max(1, Math.ceil((recentIssuedAt + cooldownMs - issuedAt) / 1000));
          fail(429, "verification_cooldown", "Please wait before requesting another verification code", { retry_after: retryAfter });
        }
      }
      for (const item of state.verificationChallenges) {
        if (item.email === normalizedEmail && !item.consumed_at) item.consumed_at = new Date(issuedAt).toISOString();
      }
      state.verificationChallenges.push(challenge);
    });
    return { email: normalizedEmail, expiresAt: challenge.expires_at, ...(exposeCode ? { code } : {}) };
  }

  async sendVerificationCode(email, { exposeCode = false } = {}) {
    const normalizedEmail = safeText(email).toLowerCase();
    if (!normalizedEmail) fail(400, "email_required", "Email is required");
    // Local fixtures have no mailbox.  Outside production, mirror the code to
    // the server log so the magic-code flow stays usable without changing the
    // HTTP contract (the response shape matches the target).
    const developmentLog = String(this.env.ENABLE_DEVELOPMENT_ACCOUNTS ?? "").toLowerCase() === "true"
      && String(this.env.NODE_ENV ?? "development").toLowerCase() !== "production";
    const smtp = await readSmtpConfig(this.store, { env: this.env }).catch(() => null);
    if (this.env.NODE_ENV === "production" && !smtp?.configured) fail(503, "smtp_not_configured", "Email verification is unavailable until SMTP is configured");
    const challenge = await this.issueEmailVerification(normalizedEmail, { exposeCode: true, enforceCooldown: true });
    if (smtp?.configured) {
      const result = await sendSmtpMail(smtp, {
        to: normalizedEmail,
        subject: "Claude Gateway email verification code",
        text: `Your verification code is ${challenge.code}. It expires in 10 minutes. If you did not request it, ignore this email.`,
      });
      if (!result.ok) {
        await this.store.transact((state) => {
          const item = state.verificationChallenges
            .filter((entry) => entry.email === normalizedEmail && entry.code_hash === hashToken(challenge.code))
            .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))[0];
          if (item && !item.consumed_at) item.consumed_at = new Date(this.clock()).toISOString();
        });
        fail(502, result.error || "smtp_send_failed", "Unable to deliver verification email");
      }
    }
    if (developmentLog && challenge.code) {
      console.log(`[dev-auth] verification code for ${normalizedEmail}: ${challenge.code}`);
    }
    // Deliberately do not report whether the address belongs to an existing
    // account.  The frontend only needs a boolean for its flow; returning a
    // constant preserves that shape without exposing account existence.
    return { isNewUser: false, ...(exposeCode && this.env.NODE_ENV !== "production" && challenge.code ? { code: challenge.code } : {}) };
  }

  #verificationCooldownMs() {
    const configured = Number(this.env.VERIFICATION_RESEND_COOLDOWN_MS);
    return Number.isFinite(configured) && configured >= 0 ? configured : VERIFICATION_RESEND_COOLDOWN_MS;
  }

  /**
   * Verify and consume a code exactly once, returning a short-lived,
   * email-bound registration token.  Both the code and token are persisted
   * only as SHA-256 hashes.
   */
  async verifyEmailCode(email, code, { ttlMs = VERIFICATION_TTL_MS } = {}) {
    return this.#consumeEmailCode(email, code, { ttlMs });
  }

  async #consumeEmailCode(email, code, { ttlMs = VERIFICATION_TTL_MS, login = false } = {}) {
    const normalizedEmail = safeText(email).toLowerCase();
    const suppliedCode = safeText(code).replace(/\s/g, "");
    if (!normalizedEmail || !/^\d{6}$/.test(suppliedCode)) fail(400, "invalid_code", "Invalid verification code");
    const now = this.clock();
    const nowIsoValue = new Date(now).toISOString();
    const rawToken = `verify_${randomBytes(24).toString("base64url")}`;
    const sessionToken = `sess_${randomBytes(32).toString("base64url")}`;
    const codeHash = hashToken(suppliedCode);
    let result = null;
    let failure = null;
    await this.store.transact((state) => {
      const candidates = state.verificationChallenges
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.email === normalizedEmail && !item.consumed_at)
        .sort((a, b) => String(b.item.issued_at).localeCompare(String(a.item.issued_at)));
      const candidate = candidates[0];
      const challengeExpiresAt = candidate ? Date.parse(candidate.item.expires_at) : NaN;
      if (!candidate || !Number.isFinite(challengeExpiresAt) || challengeExpiresAt <= now || Number(candidate.item.attempts || 0) >= Number(candidate.item.max_attempts || VERIFICATION_MAX_ATTEMPTS)) {
        failure = { code: "invalid_code", message: "Invalid verification code" };
        return;
      }
      candidate.item.attempts = Number(candidate.item.attempts || 0) + 1;
      if (candidate.item.code_hash !== codeHash) {
        if (candidate.item.attempts >= Number(candidate.item.max_attempts || VERIFICATION_MAX_ATTEMPTS)) candidate.item.consumed_at = nowIsoValue;
        candidate.item.updated_at = nowIsoValue;
        failure = { code: "invalid_code", message: "Invalid verification code" };
        return;
      }
      candidate.item.verified_at = nowIsoValue;
      candidate.item.consumed_at = nowIsoValue;
      candidate.item.updated_at = nowIsoValue;
      const user = login ? state.users.find((item) => item.email?.toLowerCase() === normalizedEmail) : null;
      if (user) {
        // Ordinary email login must not bypass disabled accounts or the
        // separate administrator-only login kind. Consume the code on denial.
        if (user.status !== "active" || (Array.isArray(user.login_kinds) && !user.login_kinds.includes("user"))) {
          failure = { status: 403, code: "account_unavailable", message: "Account is not available for this login method" };
          return;
        }
        user.email_verified = true;
        user.updated_at = nowIsoValue;
        state.sessions.push(this.#sessionRecord(user.id, sessionToken, now, this.sessionTtlMs));
        result = { accessToken: sessionToken, user: publicUser(user) };
        return;
      }
      candidate.item.token_hash = hashToken(rawToken);
      candidate.item.token_expires_at = new Date(now + ttlMs).toISOString();
      candidate.item.updated_at = nowIsoValue;
      result = login ? { verifiedToken: rawToken, needsUsername: true } : { verifiedToken: rawToken, email: normalizedEmail, expiresAt: candidate.item.token_expires_at };
    });
    if (failure) fail(failure.status || 400, failure.code, failure.message);
    return result;
  }

  async verifyCode(email, code) {
    return this.#consumeEmailCode(email, code, { login: true });
  }

  /**
   * Register a password-backed console user and immediately create a session.
   * Identity validation, password hashing, duplicate detection and persistence
   * live behind this seam so HTTP adapters never need direct user-store access.
   */
  async register({ email, username, password, verifiedToken = null } = {}) {
    const normalizedEmail = safeText(email).toLowerCase();
    const normalizedUsername = safeText(username);
    if (!normalizedEmail || !normalizedUsername) fail(400, "missing_fields", "Email and username are required");
    const suppliedVerificationToken = safeText(verifiedToken);
    const verifiedRegistration = suppliedVerificationToken.length > 0;
    if (!verifiedRegistration && (typeof password !== "string" || password.length === 0)) fail(400, "invalid_password", "Password must not be empty");
    // Hash outside the persistence transaction so the file lock is held only
    // for the identity check and insert. The check itself must remain inside
    // that transaction; a read followed by a separate insert is TOCTOU-prone
    // when two service instances register the same identity concurrently.
    const passwordHash = verifiedRegistration ? null : await this.#hashPassword(password);
    const user = defaultUser({
      username: normalizedUsername,
      email: normalizedEmail,
      // Magic-code registration authenticates this session with its verified
      // token, so it does not need to manufacture a reusable password.
      password_hash: passwordHash,
      login_kinds: ["user"],
      email_verified: verifiedRegistration,
    });
    const now = this.clock();
    const tokenHash = hashToken(suppliedVerificationToken);
    const capacity = await checkLicenseCapacity(this.store, "users", 0);
    if (capacity.enforced && capacity.reason !== "active" && capacity.reason !== "license_limit_exceeded") fail(402, capacity.reason || "license_invalid", "A valid application license is required");
    await this.store.transact((state) => {
      if (hasIdentityConflict(state.users, user)) fail(409, "identity_exists", "Email or username is already registered");
      if (capacity.enforced) assertCapacityInState(state, "users", capacity, 1);
      if (verifiedRegistration) {
        const challenge = state.verificationChallenges.find((item) => item.token_hash === tokenHash && !item.token_consumed_at);
        const tokenExpiresAt = challenge ? Date.parse(challenge.token_expires_at || challenge.expires_at) : NaN;
        if (!challenge || challenge.email !== normalizedEmail || !Number.isFinite(tokenExpiresAt) || tokenExpiresAt <= now) {
          fail(400, "invalid_verification_token", "Verification token is invalid or expired");
        }
        challenge.token_consumed_at = new Date(now).toISOString();
        challenge.updated_at = new Date(now).toISOString();
      }
      state.users.push(structuredClone(user));
    });
    await this.#audit(user, "register_user", "users", user.id);
    const accessToken = await this.createSession(user.id);
    return { accessToken, user: publicUser(user) };
  }

  async createSession(userId, { ttlMs = this.sessionTtlMs } = {}) {
    const user = await this.store.get("users", userId);
    if (!user) fail(404, "user_not_found", "User not found");
    const token = `sess_${randomBytes(32).toString("base64url")}`;
    const created = this.clock();
    await this.store.insert("sessions", this.#sessionRecord(user.id, token, created, ttlMs));
    return token;
  }

  #sessionRecord(userId, token, created, ttlMs) {
    return withTimestamps({
      id: makeId("ses_"),
      user_id: userId,
      token_hash: hashToken(token),
      created_at: new Date(created).toISOString(),
      last_seen_at: new Date(created).toISOString(),
      expires_at: new Date(created + ttlMs).toISOString(),
      revoked_at: null,
      updated_at: new Date(created).toISOString(),
    }, { create: true });
  }

  async resolveSession(token, { touch = false } = {}) {
    if (!token) return null;
    const hash = hashToken(token);
    const session = (await this.store.find("sessions", (item) => item.token_hash === hash))[0];
    const expiresAt = session ? Date.parse(session.expires_at) : NaN;
    // Treat malformed persisted timestamps as expired rather than allowing a
    // NaN comparison to accidentally keep a session valid forever.
    if (!session || session.revoked_at || !Number.isFinite(expiresAt) || expiresAt <= this.clock()) return null;
    if (touch) {
      await this.store.update("sessions", session.id, (item) => ({ ...item, last_seen_at: iso(this.clock) }));
    }
    const user = await this.store.get("users", session.user_id);
    if (!user || user.status !== "active" || user.deleted_at) return null;
    return publicUser(user);
  }

  async refreshSession(token) {
    const user = await this.resolveSession(token);
    if (!user) fail(401, "session_expired", "Session expired");
    await this.revokeSession(token);
    return this.createSession(user.id);
  }

  async revokeSession(token) {
    if (!token) return false;
    const hash = hashToken(token);
    const session = (await this.store.find("sessions", (item) => item.token_hash === hash))[0];
    if (!session) return false;
    await this.store.update("sessions", session.id, (item) => ({ ...item, revoked_at: iso(this.clock) }));
    return true;
  }

  async getUser(userId) {
    return publicUser(await this.store.get("users", userId));
  }

  async me(user) {
    assertAuthenticated(user);
    return this.getUser(user.id);
  }

  async updateMe(user, patch) {
    assertAuthenticated(user);
    const safePatch = {};
    for (const key of ["username", "email", "name", "locale", "timezone"]) {
      if (Object.hasOwn(patch || {}, key)) safePatch[key] = patch[key];
    }
    if (Object.hasOwn(safePatch, "username")) {
      safePatch.username = safeText(safePatch.username);
      if (!safePatch.username || identityKey(safePatch.username) === identityKey(user.username)) delete safePatch.username;
    }
    if (Object.hasOwn(safePatch, "email")) {
      safePatch.email = safeText(safePatch.email).toLowerCase();
      if (!safePatch.email || identityKey(safePatch.email) === identityKey(user.email)) delete safePatch.email;
    }
    const updated = await this.store.transact((state) => {
      const current = state.users.find((item) => item.id === user.id);
      if (!current) fail(404, "user_not_found", "User not found");
      const next = withTimestamps({ ...current, ...safePatch });
      if (hasIdentityConflict(state.users, next, user.id)) fail(409, "identity_exists", "Email or username is already registered");
      const index = state.users.findIndex((item) => item.id === user.id);
      state.users[index] = next;
      return structuredClone(next);
    });
    return publicUser(updated);
  }

  // ---- Users and roles -------------------------------------------------

  async listUsers(actor, options = {}) {
    assertAdmin(actor);
    const result = await this.listCollection("users", { ...options, query: options.search });
    result.users = result.items.map(publicUser);
    delete result.items;
    if (options.expand === "clients") {
      for (const user of result.users) user.clients = (await this.store.find("clients", (item) => item.owner_user_id === user.id)).map(publicClient);
    }
    return result;
  }

  async updateUser(actor, id, patch) {
    assertAdmin(actor);
    const allowed = {};
    for (const key of ["email", "username", "name", "permissions", "can_view_pool_accounts", "vendor_role", "parent_vendor_id", "discount_rate"]) {
      if (Object.hasOwn(patch || {}, key)) allowed[key] = patch[key];
    }
    if (allowed.permissions) allowed.permissions = [...new Set(allowed.permissions.map(String))];
    if (Object.hasOwn(allowed, "username")) allowed.username = safeText(allowed.username);
    if (Object.hasOwn(allowed, "email")) allowed.email = safeText(allowed.email).toLowerCase();
    const updated = await this.store.transact((state) => {
      const current = state.users.find((item) => item.id === id);
      if (!current) fail(404, "user_not_found", "User not found");
      const next = withTimestamps({ ...current, ...allowed });
      if (hasIdentityConflict(state.users, next, id)) fail(409, "identity_exists", "Email or username is already registered");
      state.users[state.users.findIndex((item) => item.id === id)] = next;
      return structuredClone(next);
    });
    await this.#audit(actor, "update_user", "users", id, { fields: Object.keys(allowed) });
    return publicUser(updated);
  }

  async setUserRole(actor, id, role) {
    assertAdmin(actor);
    const allowed = new Set(["user", "admin", "vendor", "account_viewer"]);
    if (!allowed.has(role)) fail(400, "invalid_role", "Unsupported role");
    return publicUser(await this.updateCollection("users", id, { role }, { actor, auditAction: "set_user_role" }));
  }

  async setUserStatus(actor, id, status) {
    assertAdmin(actor);
    if (!["active", "banned", "disabled"].includes(status)) fail(400, "invalid_status", "Unsupported status");
    return publicUser(await this.updateCollection("users", id, { status }, { actor, auditAction: "set_user_status" }));
  }

  // ---- Client/API key lifecycle ---------------------------------------

  async clientUsageAmounts() {
    const [usage, logs, clients, groups] = await Promise.all([
      this.store.collection("usage").catch(() => []),
      this.store.collection("logs").catch(() => []),
      this.store.collection("clients").catch(() => []),
      this.store.collection("groups").catch(() => []),
    ]);
    const multiplierByGroup = new Map((Array.isArray(groups) ? groups : []).map((group) => {
      const value = asNumber(group?.cost_multiplier, 1);
      return [group?.id, Number.isFinite(value) && value > 0 ? value : 1];
    }));
    const multiplierByClient = new Map((Array.isArray(clients) ? clients : []).map((client) => [client?.id, multiplierByGroup.get(client?.group_id) ?? 1]));
    const rows = [...(Array.isArray(usage) ? usage : []), ...(Array.isArray(logs) ? logs : [])];
    const seen = new Set();
    const amounts = new Map();
    for (const row of rows) {
      if (!row?.client_id || row.blocked) continue;
      const normalized = consoleLog(row, multiplierByClient.get(row.client_id));
      // Logs and usage rows for one request do not always share trace_id.
      // usageIdentity matches the console summary so a key is not billed twice.
      const key = usageIdentity(normalized);
      if (seen.has(key)) continue;
      seen.add(key);
      amounts.set(row.client_id, asNumber(amounts.get(row.client_id)) + asNumber(normalized.cost));
    }
    return amounts;
  }

  async listClients(actor, { includeDeleted = false, all = false } = {}) {
    assertAuthenticated(actor);
    let items = await this.store.collection("clients");
    if (!all && !isAdmin(actor)) items = items.filter((item) => item.owner_user_id === actor.id);
    if (!includeDeleted) items = items.filter((item) => !item.deleted_at);
    const amounts = await this.clientUsageAmounts();
    return items.map((item) => publicClient({ ...item, spend_usd: Math.max(asNumber(item.spend_usd), asNumber(amounts.get(item.id))) }));
  }

  async getClient(actor, id) {
    assertAuthenticated(actor);
    const client = await this.store.get("clients", id);
    if (!client || client.deleted_at) fail(404, "client_not_found", "Client not found");
    if (!isAdmin(actor) && client.owner_user_id !== actor.id) fail(403, "forbidden", "Client does not belong to this user");
    const amounts = await this.clientUsageAmounts();
    return publicClient({ ...client, spend_usd: Math.max(asNumber(client.spend_usd), asNumber(amounts.get(client.id))) });
  }

  async createClient(actor, input = {}) {
    assertAuthenticated(actor);
    const name = safeText(input.name);
    if (!name) fail(400, "invalid_name", "Client name is required");
    const rawToken = `sk-${randomBytes(24).toString("base64url")}`;
    const client = defaultClient({
      owner_user_id: actor.id,
      name,
      status: isAdmin(actor) ? "active" : "pending",
      group_id: input.group_id || null,
      quota_usd: input.quota_usd == null || input.quota_usd === "" ? null : asNumber(input.quota_usd),
      quota_5h_usd: Math.max(0, asNumber(input.quota_5h_usd)),
      quota_7d_usd: Math.max(0, asNumber(input.quota_7d_usd)),
      ip_allowlist_mode: "off",
      allowed_ips: [],
      token_hash: hashToken(rawToken),
      token_created_at: iso(this.clock),
    });
    await this.store.insert("clients", client);
    await this.#audit(actor, "create_client", "clients", client.id, { status: client.status });
    return { ...publicClient(client), token: rawToken };
  }

  async updateClient(actor, id, patch = {}) {
    assertAuthenticated(actor);
    const current = await this.store.get("clients", id);
    if (!current) fail(404, "client_not_found", "Client not found");
    if (!isAdmin(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Client does not belong to this user");
    const allowed = {};
    for (const key of ["name", "group_id", "quota_usd", "quota_5h_usd", "quota_7d_usd"]) {
      if (Object.hasOwn(patch, key)) allowed[key] = key === "name" ? safeText(patch[key]) : patch[key];
    }
    if (Object.hasOwn(allowed, "quota_usd")) allowed.quota_usd = allowed.quota_usd === "" || allowed.quota_usd == null ? null : Math.max(0, asNumber(allowed.quota_usd));
    for (const key of ["quota_5h_usd", "quota_7d_usd"]) if (Object.hasOwn(allowed, key)) allowed[key] = Math.max(0, asNumber(allowed[key]));
    if (Object.hasOwn(patch, "ip_allowlist_mode") || Object.hasOwn(patch, "allowed_ips")) {
      const mode = Object.hasOwn(patch, "ip_allowlist_mode") ? patch.ip_allowlist_mode : (current.ip_allowlist_mode ?? "off");
      const ips = Object.hasOwn(patch, "allowed_ips") ? normalizeAllowedIps(patch.allowed_ips) : normalizeAllowedIps(current.allowed_ips ?? []);
      Object.assign(allowed, normalizeAllowlist(mode, ips));
    }
    return publicClient(await this.updateCollection("clients", id, allowed, { actor, auditAction: "update_client" }));
  }

  async setClientStatus(actor, id, status) {
    assertAuthenticated(actor);
    const current = await this.store.get("clients", id);
    if (!current) fail(404, "client_not_found", "Client not found");
    if (!isAdmin(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Client does not belong to this user");
    if (!["active", "disabled", "pending", "suspended"].includes(status)) fail(400, "invalid_status", "Unsupported client status");
    return publicClient(await this.updateCollection("clients", id, { status }, { actor, auditAction: "set_client_status" }));
  }

  async deleteClient(actor, id) {
    assertAuthenticated(actor);
    const current = await this.store.get("clients", id);
    if (!current) fail(404, "client_not_found", "Client not found");
    if (!isAdmin(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Client does not belong to this user");
    return publicClient(await this.updateCollection("clients", id, { status: "deleted", deleted_at: iso(this.clock) }, { actor, auditAction: "delete_client" }));
  }

  async rotateClient(actor, id) {
    assertAuthenticated(actor);
    const current = await this.store.get("clients", id);
    if (!current) fail(404, "client_not_found", "Client not found");
    if (!isAdmin(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Client does not belong to this user");
    if (["suspended", "deleted"].includes(current.status)) fail(409, "invalid_client_state", "Cannot rotate this client");
    const rawToken = `sk-${randomBytes(24).toString("base64url")}`;
    const updated = await this.updateCollection("clients", id, { token_hash: hashToken(rawToken), token_created_at: iso(this.clock) }, { actor, auditAction: "rotate_client" });
    return { ...publicClient(updated), token: rawToken };
  }

  async authenticateClientToken(token) {
    const hash = hashToken(token);
    const client = (await this.store.find("clients", (item) => item.token_hash === hash && item.status === "active" && !item.deleted_at))[0];
    if (!client) return null;
    return publicClient(client);
  }

  async listPendingClients(actor) {
    assertAdmin(actor);
    return (await this.store.find("clients", (item) => item.status === "pending" && !item.deleted_at)).map(publicClient);
  }

  async approveClient(actor, id, approved = true) {
    assertAdmin(actor);
    return this.setClientStatus(actor, id, approved ? "active" : "suspended");
  }

  // ---- Groups ----------------------------------------------------------

  async listGroups(actor, { assignableOnly = false } = {}) {
    assertAuthenticated(actor);
    let groups = await this.store.collection("groups");
    if (isVendor(actor) && !isAccountPoolObserver(actor)) groups = groups.filter((group) => group.owner_user_id === actor.id || group.vendor_assignable || group.is_default);
    else if (assignableOnly) groups = groups.filter((group) => group.vendor_assignable || group.is_default);
    const accounts = (await this.store.collection("oauthAccounts")).filter(isClaudeAccount);
    const clients = await this.store.collection("clients");
    return groups.map((group) => ({
      ...group,
      account_count: accounts.filter((account) => account.group_id === group.id).length,
      client_count: clients.filter((client) => client.group_id === group.id && !client.deleted_at).length,
    }));
  }

  async createGroup(actor, input = {}) {
    assertVendorOrAdmin(actor);
    const name = safeText(input.name);
    if (!name) fail(400, "invalid_name", "Group name is required");
    const multiplier = asNumber(input.cost_multiplier, 1);
    if (!Number.isFinite(multiplier) || multiplier < 0.1 || multiplier > 10) fail(400, "invalid_multiplier", "Multiplier must be between 0.1 and 10");
    return this.createCollection("groups", {
      name,
      description: input.description == null ? null : safeText(input.description),
      cost_multiplier: multiplier.toFixed(3),
      color: input.color == null || input.color === "" ? null : safeText(input.color),
      vendor_assignable: isAdmin(actor) ? input.vendor_assignable !== false : false,
      is_default: false,
      owner_user_id: isAdmin(actor) ? (input.owner_user_id || null) : actor.id,
    }, { actor, auditAction: "create_group" });
  }

  async updateGroup(actor, id, patch = {}) {
    assertVendorOrAdmin(actor);
    const current = await this.store.get("groups", id);
    if (!current) fail(404, "group_not_found", "Group not found");
    if (isVendor(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Group is owned by another operator");
    const allowed = {};
    const keys = isAdmin(actor) ? ["name", "description", "color", "vendor_assignable"] : ["name", "description", "color"];
    for (const key of keys) if (Object.hasOwn(patch, key)) allowed[key] = patch[key];
    if (Object.hasOwn(patch, "cost_multiplier")) {
      const multiplier = asNumber(patch.cost_multiplier, NaN);
      if (!Number.isFinite(multiplier) || multiplier < 0.1 || multiplier > 10) fail(400, "invalid_multiplier", "Multiplier must be between 0.1 and 10");
      allowed.cost_multiplier = multiplier.toFixed(3);
    }
    return this.updateCollection("groups", id, allowed, { actor, auditAction: "update_group" });
  }

  async deleteGroup(actor, id) {
    assertVendorOrAdmin(actor);
    const group = await this.store.get("groups", id);
    if (!group) fail(404, "group_not_found", "Group not found");
    if (isVendor(actor) && group.owner_user_id !== actor.id) fail(403, "forbidden", "Group is owned by another operator");
    if (group.is_default) fail(409, "default_group", "The default group cannot be deleted");
    const clients = await this.store.find("clients", (item) => item.group_id === id);
    if (clients.length) fail(409, "group_in_use", "Group is still assigned to clients");
    return this.deleteCollection("groups", id, { actor, auditAction: "delete_group" });
  }

  // ---- Plans, subscriptions, orders and billing ----------------------
  // The recovered frontend establishes these DTOs and transitions. The
  // private target implementation is unknown; BillingService therefore keeps
  // the reconstruction isolated and enforces server-side price/settlement.
  async listPlans(actor, options = {}) { return this.billingDomain.listPlans(actor, options); }
  async createPlan(actor, input = {}) { return this.billingDomain.createPlan(actor, input); }
  async updatePlan(actor, id, patch = {}) { return this.billingDomain.updatePlan(actor, id, patch); }
  async deletePlan(actor, id) { return this.billingDomain.deletePlan(actor, id); }
  async listSubscriptions(actor, options = {}) { return this.billingDomain.listSubscriptions(actor, options); }
  async previewSubscription(actor, input = {}) { return this.billingDomain.previewSubscription(actor, input); }
  async subscribe(actor, input = {}) { return this.billingDomain.subscribe(actor, input); }
  async activateOrder(actor, input = {}) { return this.billingDomain.activateOrder(actor, input); }
  async getOrder(actor, outTradeNo) { return this.billingDomain.getOrder(actor, outTradeNo); }
  async billing(actor) { return this.billingDomain.billing(actor); }
  async listPendingOrders(actor) { return this.billingDomain.listPendingOrders(actor); }
  async previewGrantSubscription(actor, userId, input = {}) { return this.billingDomain.previewGrantSubscription(actor, userId, input); }
  async grantSubscription(actor, userId, input = {}) { return this.billingDomain.grantSubscription(actor, userId, input); }
  async updateSubscription(actor, id, patch = {}) { return this.billingDomain.updateSubscription(actor, id, patch); }
  async revokeSubscription(actor, id) { return this.billingDomain.revokeSubscription(actor, id); }
  async adjustQuotaBalance(actor, userId, input = {}) { return this.billingDomain.adjustQuotaBalance(actor, userId, input); }
  async paymentConfiguration() { return this.billingDomain.paymentConfiguration(); }

  // ---- Logs and usage --------------------------------------------------

  async appendUsage(input = {}, actor = null) {
    const userId = input.user_id || actor?.id || null;
    const createdAt = input.created_at || iso(this.clock);
    const usage = defaultUsage({
      user_id: userId,
      client_id: input.client_id || null,
      model: input.request_model || input.model || null,
      created_at: createdAt,
      cost_official_usd: asNumber(input.cost_official_usd ?? input.official_usd),
      spend_usd: asNumber(input.spend_usd),
      input_tokens: asInt(input.input_tokens),
      output_tokens: asInt(input.output_tokens),
      cache_creation_input_tokens: asInt(input.cache_creation_input_tokens),
      cache_read_input_tokens: asInt(input.cache_read_input_tokens),
      request_count: 1,
    });
    await this.store.transact((state) => {
      state.usage.push(usage);
      const target = state.clients.find((item) => item.id === usage.client_id);
      if (target) {
        target.spend_usd = asNumber(target.spend_usd) + asNumber(usage.spend_usd);
        target.last_used_at = createdAt;
        target.updated_at = usage.updated_at;
      }
    });
    return clone(usage);
  }

  async appendRequest(input = {}, actor = null) {
    const userId = input.user_id || actor?.id || null;
    const client = input.client_id ? await this.store.get("clients", input.client_id) : null;
    const log = defaultLog({
      ...input,
      user_id: userId,
      client_name: input.client_name || client?.name || null,
      client_ip: input.client_ip ? normalizeIp(input.client_ip) || null : null,
      blocked: Boolean(input.blocked),
      ip_allowlist_would_block: Boolean(input.ip_allowlist_would_block),
    });
    const inputTokens = asInt(input.input_tokens);
    const outputTokens = asInt(input.output_tokens);
    const cacheWrite = asInt(input.cache_creation_input_tokens);
    const cacheRead = asInt(input.cache_read_input_tokens);
    const totalTokens = asInt(input.total_tokens, inputTokens + outputTokens + cacheWrite + cacheRead);
    const usage = defaultUsage({
      user_id: userId,
      client_id: input.client_id || null,
      client_name: input.client_name || client?.name || null,
      account_id: input.account_id || input.oauth_account_id || null,
      oauth_account_id: input.oauth_account_id || input.account_id || null,
      model: input.request_model || input.model || null,
      request_model: input.request_model || input.model || null,
      billed_model: input.billed_model || input.request_model || input.model || null,
      created_at: log.created_at,
      cost_official_usd: asNumber(input.cost_official_usd ?? input.official_usd),
      spend_usd: asNumber(input.spend_usd),
      billing_multiplier: input.billing_multiplier ?? null,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cache_creation_input_tokens: cacheWrite,
      cache_read_input_tokens: cacheRead,
      total_tokens: totalTokens,
      status_code: asInt(input.status_code, 200),
      request_count: 1,
    });
    await this.store.transact((state) => {
      state.logs.push(log);
      // A gateway-blocked request never reached a model, so it must not inflate
      // token, spend, or request counters. The log remains visible to the
      // client IP / request-log views.
      if (!log.blocked) state.usage.push(usage);
      const target = state.clients.find((item) => item.id === log.client_id);
      if (target) {
        target.spend_usd = asNumber(target.spend_usd) + asNumber(usage.spend_usd);
        target.last_used_at = log.created_at;
        target.updated_at = log.updated_at;
      }
    });
    // Event publication is intentionally best-effort and never changes the
    // request transaction result. The Kafka adapter returns not_configured
    // when no producer is provisioned.
    await kafkaPublishEvent("request", { id: log.id, trace_id: log.trace_id || null, user_id: log.user_id, client_id: log.client_id, model: log.request_model || null, status_code: log.status_code ?? null, blocked: Boolean(log.blocked), created_at: log.created_at }).catch(() => undefined);
    return clone(log);
  }

  async listLogs(actor, options = {}) {
    assertAuthenticated(actor);
    let logs = await this.store.collection("logs");
    if (!isAdmin(actor)) logs = logs.filter((item) => item.user_id === actor.id);
    if (options.client_id) logs = logs.filter((item) => item.client_id === options.client_id);
    if (String(options.blocked) === "true") logs = logs.filter((item) => item.blocked);
    if (options.since) logs = logs.filter((item) => item.created_at >= options.since);
    if (options.until) logs = logs.filter((item) => item.created_at <= options.until);
    logs.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, asInt(options.limit, DEFAULT_PAGE_SIZE)));
    let start = 0;
    if (options.cursor_id) {
      const index = logs.findIndex((item) => item.id === options.cursor_id || item.trace_id === options.cursor_id);
      if (index >= 0) start = index + 1;
    }
    const items = logs.slice(start, start + limit).map(clone);
    const last = items.at(-1);
    return { items, cursor: last && start + limit < logs.length ? { createdAt: last.created_at, id: last.id } : null };
  }

  async usage(actor, options = {}) {
    assertAuthenticated(actor);
    let rows = await this.store.collection("usage");
    if (!isAdmin(actor)) rows = rows.filter((item) => item.user_id === actor.id);
    for (const key of ["client_id", "model"]) if (options[key]) rows = rows.filter((item) => item[key] === options[key]);
    if (options.since) rows = rows.filter((item) => item.created_at >= options.since);
    if (options.until) rows = rows.filter((item) => item.created_at <= options.until);
    const granularity = options.granularity === "day" ? "day" : "hour";
    const buckets = new Map();
    for (const row of rows) {
      const date = new Date(row.created_at);
      if (Number.isNaN(date.getTime())) continue;
      const key = granularity === "day" ? date.toISOString().slice(0, 10) : date.toISOString().slice(0, 13) + ":00:00.000Z";
      const bucket = buckets.get(key) || { timestamp: key, spend_usd: 0, request_count: 0, input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
      bucket.spend_usd += asNumber(row.spend_usd);
      bucket.request_count += asInt(row.request_count, 1);
      bucket.input_tokens += asInt(row.input_tokens);
      bucket.output_tokens += asInt(row.output_tokens);
      bucket.cache_creation_input_tokens += asInt(row.cache_creation_input_tokens);
      bucket.cache_read_input_tokens += asInt(row.cache_read_input_tokens);
      buckets.set(key, bucket);
    }
    return { granularity, buckets: [...buckets.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp)) };
  }

  async vendorUsage(actor, options = {}) {
    assertVendorOrAdmin(actor);
    let rows = await this.store.collection("usage");
    if (isVendor(actor)) rows = rows.filter((item) => item.user_id === actor.id);
    if (options.owner_user_id && isAdmin(actor)) rows = rows.filter((item) => item.user_id === options.owner_user_id);
    if (options.since) rows = rows.filter((item) => item.created_at >= options.since);
    if (options.until) rows = rows.filter((item) => item.created_at <= options.until);
    const dayMap = new Map();
    const accountMap = new Map();
    const modelUsage = { opus: 0, fable: 0 };
    for (const row of rows) {
      const day = String(row.created_at).slice(0, 10);
      const bucket = dayMap.get(day) || { date: day, spend_usd: 0, request_count: 0, input_tokens: 0, output_tokens: 0 };
      bucket.spend_usd += asNumber(row.spend_usd);
      bucket.request_count += asInt(row.request_count, 1);
      bucket.input_tokens += asInt(row.input_tokens);
      bucket.output_tokens += asInt(row.output_tokens);
      dayMap.set(day, bucket);
      const account = accountMap.get(row.user_id) || { user_id: row.user_id, spend_usd: 0, request_count: 0 };
      account.spend_usd += asNumber(row.spend_usd);
      account.request_count += asInt(row.request_count, 1);
      accountMap.set(row.user_id, account);
      const model = String(row.model || "").toLowerCase();
      if (model.includes("opus")) modelUsage.opus += asNumber(row.spend_usd);
      if (model.includes("fable")) modelUsage.fable += asNumber(row.spend_usd);
    }
    return { days: [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date)), accounts: [...accountMap.values()], model_usage: modelUsage, model_usage_generated_at: iso(this.clock) };
  }

  // ---- Vendors ---------------------------------------------------------

  async listVendors(actor, { includeUsage = false } = {}) {
    assertVendorManager(actor);
    let vendors = await this.store.find("users", (item) => item.role === "vendor");
    if (isVendor(actor)) vendors = vendors.filter((item) => item.id === actor.id);
    const result = vendors.map(publicUser);
    if (includeUsage) {
      for (const item of result) item.usage = await this.vendorUsage(actor, { owner_user_id: item.id });
    }
    return { items: result };
  }

  async createVendor(actor, input = {}) {
    assertAdmin(actor);
    const username = safeText(input.username || input.email);
    const password = safeText(input.password);
    if (!username || !password) fail(400, "invalid_vendor", "Username/email and password are required");
    const email = safeText(input.email || (username.includes("@") ? username : "")).toLowerCase();
    const passwordHash = await this.#hashPassword(password);
    const user = defaultUser({ username, email, role: "vendor", vendor_role: input.vendor_role || "standard", password_hash: passwordHash, login_kinds: ["user", "admin"] });
    const userCapacity = await checkLicenseCapacity(this.store, "users", 1);
    if (userCapacity.enforced && !userCapacity.allowed) fail(402, userCapacity.reason || "license_limit_exceeded", "当前许可证的用户额度已用完。请升级授权或清理名额后重试。");
    await this.store.transact((state) => {
      if (hasIdentityConflict(state.users, user)) fail(409, "identity_exists", "Email or username is already registered");
      if (userCapacity.enforced) assertCapacityInState(state, "users", userCapacity, 1);
      state.users.push(structuredClone(user));
    });
    await this.#audit(actor, "create_vendor", "users", user.id);
    return publicUser(user);
  }

  async updateVendor(actor, id, patch = {}) {
    assertVendorManager(actor);
    if (isVendor(actor) && id !== actor.id) fail(403, "forbidden", "Vendor cannot modify another vendor");
    const current = await this.store.get("users", id);
    if (!current || current.role !== "vendor") fail(404, "vendor_not_found", "Vendor not found");
    const allowed = {};
    for (const key of ["email", "username", "vendor_role", "can_view_pool_accounts", "permissions", "status"]) if (Object.hasOwn(patch, key)) allowed[key] = patch[key];
    if (allowed.permissions) allowed.permissions = [...new Set(allowed.permissions.map(String))];
    if (Object.hasOwn(allowed, "username")) allowed.username = safeText(allowed.username);
    if (Object.hasOwn(allowed, "email")) allowed.email = safeText(allowed.email).toLowerCase();
    const capacity = Object.hasOwn(allowed, "status") && allowed.status === "active"
      ? await checkLicenseCapacity(this.store, "users", 0)
      : null;
    const updated = await this.store.transact((state) => {
      const currentInState = state.users.find((item) => item.id === id);
      if (!currentInState) fail(404, "vendor_not_found", "Vendor not found");
      const next = withTimestamps({ ...currentInState, ...allowed });
      if (hasIdentityConflict(state.users, next, id)) fail(409, "identity_exists", "Email or username is already registered");
      if (!consumesLicenseSlot("users", currentInState) && consumesLicenseSlot("users", next) && capacity?.enforced) {
        if (!["active", "license_limit_exceeded"].includes(capacity.reason)) fail(402, capacity.reason || "license_invalid", "A valid application license is required");
        assertCapacityInState(state, "users", capacity, 1);
      }
      state.users[state.users.findIndex((item) => item.id === id)] = next;
      return structuredClone(next);
    });
    await this.#audit(actor, "update_vendor", "users", id, { fields: Object.keys(allowed) });
    return publicUser(updated);
  }

  async changeVendorPassword(actor, id, password) {
    assertVendorManager(actor);
    if (isVendor(actor) && id !== actor.id) fail(403, "forbidden", "Vendor cannot modify another vendor");
    const passwordHash = await this.#hashPassword(safeText(password));
    await this.updateCollection("users", id, { password_hash: passwordHash }, { actor, auditAction: "change_vendor_password" });
    return { ok: true };
  }

  async deleteVendor(actor, id) {
    assertAdmin(actor);
    const current = await this.store.get("users", id);
    if (!current || current.role !== "vendor") fail(404, "vendor_not_found", "Vendor not found");
    await this.updateCollection("users", id, { status: "disabled", deleted_at: iso(this.clock) }, { actor, auditAction: "delete_vendor" });
    return { ok: true };
  }

  // ---- OAuth account pool (offline state only) ------------------------

  async listOAuthAccounts(actor, options = {}) {
    if (!canManageAccounts(actor)) fail(403, "forbidden", "Account pool access denied");
    let rows = (await this.store.collection("oauthAccounts")).filter(isClaudeAccount);
    if (isVendor(actor)) {
      const childIds = isVendorAdmin(actor)
        ? new Set((await this.store.find("users", (item) => item.role === "vendor" && item.parent_vendor_id === actor.id)).map((item) => item.id))
        : new Set();
      rows = rows.filter((item) => !item.owner_user_id || item.owner_user_id === actor.id || childIds.has(item.owner_user_id));
    }
    if (options.status) rows = rows.filter((item) => item.status === options.status);
    if (options.group) rows = rows.filter((item) => item.group_id === options.group);
    if (options.owner) rows = rows.filter((item) => item.owner_user_id === options.owner);
    return { accounts: rows.map((row) => publicOAuthAccount(isAccountPoolObserver(actor) ? { ...row, can_manage: false } : row)), total: rows.length, page: asInt(options.page, 1), page_size: asInt(options.page_size, DEFAULT_PAGE_SIZE) };
  }

  async createOAuthAccount(actor, input = {}) {
    assertVendorOrAdmin(actor);
    if (hasCredentialInput(input)) {
      if (!isAdmin(actor) && !isVendorAdmin(actor)) fail(403, "forbidden", "Only platform administrators or vendor administrators can import OAuth tokens");
      return (await this.importOAuthToken(actor, input)).account;
    }
    assertOAuthMetadata(input);
    const requestedProvider = input.provider ?? "anthropic";
    if (!isClaudeProvider(requestedProvider)) fail(400, "unsupported_provider", "Only Claude/Anthropic provider accounts are supported", { provider: String(requestedProvider) });
    if (input.auth_kind != null && !isClaudeOAuthAccount(input.auth_kind)) fail(400, "unsupported_auth_kind", "Only OAuth authentication is supported");
    if (input.inference_backend != null && !isClaudeInferenceBackend(input.inference_backend)) fail(400, "unsupported_inference_backend", "Claude runtime must be native or docker");
    const account = withTimestamps({
      id: makeId("oa_"),
      provider: normalizeClaudeProvider(requestedProvider),
      auth_kind: "oauth",
      account_type: input.account_type || "unknown",
      inference_backend: input.inference_backend ?? "native",
      email: safeText(input.email),
      label: safeText(input.label || input.email || "offline-account"),
      owner_user_id: isAdmin(actor) ? (input.owner_user_id || null) : actor.id,
      group_id: input.group_id || null,
      status: "active",
      error_code: null,
      error_message: null,
      subscription_info: input.subscription_info || null,
      last_used_at: null,
      usage: {},
      // Never persist raw OAuth/API secrets in this local reconstruction.
      credential_present: Boolean(input.access_token || input.refresh_token || input.session_key || input.api_key),
    }, { create: true });
    const accountCapacity = await checkLicenseCapacity(this.store, "accounts", 1);
    if (accountCapacity.enforced && !accountCapacity.allowed) fail(402, accountCapacity.reason || "license_limit_exceeded", "当前许可证的账号额度已用完。请升级授权或清理名额后重试。");
    if (accountCapacity.enforced) await this.store.transact(state => { assertCapacityInState(state, "accounts", accountCapacity, 1); state.oauthAccounts.push(structuredClone(account)); });
    else await this.store.insert("oauthAccounts", account);
    await this.#audit(actor, "create_oauth_account", "oauthAccounts", account.id);
    return publicOAuthAccount(account);
  }

  async importOAuthToken(actor, input = {}) {
    assertAuthenticated(actor);
    if (!isAdmin(actor) && !isVendorAdmin(actor)) fail(403, "forbidden", "Only platform administrators or vendor administrators can import OAuth tokens");
    try {
      const result = await importClaudeOAuthToken({ store: this.store, user: actor, input, env: this.env, clock: this.clock });
      await this.#audit(actor, "import_oauth_token", "oauthAccounts", result.account.id, { replaced: result.overwritten, fingerprint: result.account.token_fingerprint });
      return result;
    } catch (cause) {
      if (cause instanceof OAuthTokenImportError) fail(cause.status, cause.code, cause.message);
      if (cause?.status === 402 && typeof cause?.code === "string" && cause.code.startsWith("license_")) fail(402, cause.code, cause.message || "A valid application license is required");
      throw cause;
    }
  }

  async updateOAuthAccount(actor, id, patch = {}) {
    assertVendorOrAdmin(actor);
    assertOAuthMetadata(patch);
    const current = await this.store.get("oauthAccounts", id);
    if (!current) fail(404, "oauth_account_not_found", "OAuth account not found");
    assertClaudeAccount(current);
    if (isVendor(actor) && current.owner_user_id && current.owner_user_id !== actor.id) fail(403, "forbidden", "Account is owned by another vendor");
    const allowed = {};
    for (const key of ["label", "group_id", "owner_user_id", "status", "account_type", "subscription_info", "auth_kind", "inference_backend", "cc_template_id", "provider"]) if (Object.hasOwn(patch, key)) allowed[key] = patch[key];
    if (Object.hasOwn(allowed, "auth_kind") && !isClaudeOAuthAccount(allowed.auth_kind)) fail(400, "unsupported_auth_kind", "Only OAuth authentication is supported");
    if (Object.hasOwn(allowed, "inference_backend") && !isClaudeInferenceBackend(allowed.inference_backend)) fail(400, "unsupported_inference_backend", "Claude runtime must be native or docker");
    allowed.auth_kind = "oauth";
    allowed.inference_backend = allowed.inference_backend ?? "native";
    if (Object.hasOwn(allowed, "provider")) {
      if (!isClaudeProvider(allowed.provider)) fail(400, "unsupported_provider", "Only Claude/Anthropic provider accounts are supported", { provider: String(allowed.provider) });
      allowed.provider = normalizeClaudeProvider(allowed.provider);
    }
    if (isVendor(actor)) delete allowed.owner_user_id;
    return publicOAuthAccount(await this.updateCollection("oauthAccounts", id, allowed, { actor, auditAction: "update_oauth_account" }));
  }

  async deleteOAuthAccount(actor, id) {
    assertVendorOrAdmin(actor);
    const current = await this.store.get("oauthAccounts", id);
    if (!current) fail(404, "oauth_account_not_found", "OAuth account not found");
    assertClaudeAccount(current);
    if (isVendor(actor) && current.owner_user_id && current.owner_user_id !== actor.id) fail(403, "forbidden", "Account is owned by another vendor");
    return publicOAuthAccount(await this.updateCollection("oauthAccounts", id, { status: "deleted", deleted_at: iso(this.clock) }, { actor, auditAction: "delete_oauth_account" }));
  }

  async oauthAction(actor, id, action) {
    assertVendorOrAdmin(actor);
    const current = await this.store.get("oauthAccounts", id);
    if (!current) fail(404, "oauth_account_not_found", "OAuth account not found");
    assertClaudeAccount(current);
    const patch = action === "clear-error" ? { error_code: null, error_message: null, status: "active" } : action === "refresh" ? { last_refreshed_at: iso(this.clock), error_code: null, error_message: null } : action === "refresh-usage" ? { usage_refreshed_at: iso(this.clock) } : action === "pull-identity" ? { identity_pulled_at: iso(this.clock) } : { last_action: action };
    const result = await this.updateCollection("oauthAccounts", id, patch, { actor, auditAction: `oauth_${action}` });
    return { ...publicOAuthAccount(result), offline: true };
  }

  async oauthSummary(actor) {
    await this.listOAuthAccounts(actor);
    const rows = await this.store.find("oauthAccounts", (item) => item.status !== "deleted" && isClaudeAccount(item));
    return { total_cost: 0, total_cost_7d: 0, total_cost_30d: 0, avg_multiplier: 1, request_count: 0, cache_hit_rate_upstream: null, cache_hit_rate_client: null, upstream_cache_read: 0, upstream_cache_write: 0, client_cache_read: 0, client_cache_write: 0, account_count: rows.length };
  }

  async oauthUsageWindows(actor, ids = null) {
    await this.listOAuthAccounts(actor);
    const rows = await this.store.find("oauthAccounts", (item) => item.status !== "deleted" && isClaudeAccount(item) && (!ids?.length || ids.includes(item.id)));
    const usage_windows = Object.fromEntries(rows.map((row) => [row.id, row.usage_windows || {}]));
    return { usage_windows, total_accounts: rows.length, generated_at: iso(this.clock) };
  }

  async oauthEffectiveCapacity(actor) {
    const result = await this.listOAuthAccounts(actor);
    const rows = result.accounts.filter((item) => item.status === "active");
    return { effective_fable_accounts: rows.filter((item) => item.account_type === "fable").length, effective_non_fable_accounts: rows.filter((item) => item.account_type !== "fable").length, eligible_accounts: rows.length, counted_accounts: rows.length, quota_detail_failures: 0, missing_quota_accounts: 0, collected_at: iso(this.clock), oldest_utilization_updated_at: null };
  }

  // ---- Outbound proxies (never probes the network) --------------------

  async listProxies(actor, options = {}) {
    assertVendorOrAdmin(actor);
    let rows = await this.store.collection("outboundProxies");
    if (isVendor(actor)) rows = rows.filter((item) => item.owner_user_id === actor.id || item.available_for_binding);
    const { page, limit, offset } = pageArgs(options);
    return { proxies: rows.slice(offset, offset + limit).map((row) => ({ ...row, secret_present: Boolean(row.secret_present) })), total: rows.length, page, limit };
  }

  async createProxy(actor, input = {}) {
    assertVendorOrAdmin(actor);
    const proxy = withTimestamps({ id: makeId("proxy_"), name: safeText(input.name || input.host || "offline-proxy"), scheme: input.scheme || "http", host: safeText(input.host), port: asInt(input.port), username: safeText(input.username), owner_user_id: isAdmin(actor) ? (input.owner_user_id || null) : actor.id, enabled: input.enabled !== false, available_for_binding: input.available_for_binding !== false, secret_present: Boolean(input.password), last_test: null, ...input }, { create: true });
    delete proxy.password;
    await this.store.insert("outboundProxies", proxy);
    return proxy;
  }

  async updateProxy(actor, id, patch = {}) {
    assertVendorOrAdmin(actor);
    const current = await this.store.get("outboundProxies", id);
    if (!current) fail(404, "proxy_not_found", "Proxy not found");
    if (isVendor(actor) && current.owner_user_id !== actor.id) fail(403, "forbidden", "Proxy is owned by another vendor");
    const allowed = {};
    for (const key of ["name", "scheme", "host", "port", "username", "enabled", "available_for_binding"]) if (Object.hasOwn(patch, key)) allowed[key] = patch[key];
    if (Object.hasOwn(patch, "password")) allowed.secret_present = Boolean(patch.password);
    return this.updateCollection("outboundProxies", id, allowed, { actor, auditAction: "update_proxy" });
  }

  async deleteProxies(actor, ids = []) {
    assertVendorOrAdmin(actor);
    const removed = [];
    for (const id of ids) {
      const current = await this.store.get("outboundProxies", id);
      if (!current) continue;
      if (isVendor(actor) && current.owner_user_id !== actor.id) continue;
      removed.push(await this.store.remove("outboundProxies", id));
    }
    return { deleted: removed.map((item) => item.id) };
  }

  async testProxy(actor, id) {
    assertVendorOrAdmin(actor);
    const current = await this.store.get("outboundProxies", id);
    if (!current) fail(404, "proxy_not_found", "Proxy not found");
    const testedAt = iso(this.clock);
    let observation;
    try {
      observation = await probeProxy(current);
    } catch (cause) {
      observation = { ok: false, status: "unreachable", health_status: "unhealthy", http_status: null, latency_ms: null, error: cause?.message || "proxy_probe_failed" };
    }
    const next = await this.updateCollection("outboundProxies", id, {
      health_status: observation.health_status || (observation.ok ? "healthy" : "unhealthy"),
      last_test_at: testedAt,
      last_test_ok: observation.ok === true,
      last_test: { ...observation, tested_at: testedAt },
      success_count: (Number(current.success_count) || 0) + (observation.ok ? 1 : 0),
      fail_count: (Number(current.fail_count) || 0) + (observation.ok ? 0 : 1),
    }, { actor, auditAction: "test_proxy" });
    return { ...observation, ok: observation.ok === true, proxy_id: id, id, name: next.name, tested_at: testedAt };
  }

  // ---- Audit and diagnostics ------------------------------------------

  async #audit(actor, action, resource, resourceId, details = null) {
    const safeDetails = details && typeof details === "object" ? clone(details) : details;
    if (safeDetails && typeof safeDetails === "object") {
      for (const key of ["password", "password_hash", "token", "token_hash", "access_token", "refresh_token", "session_key", "api_key"]) delete safeDetails[key];
    }
    const record = withTimestamps({
      id: makeId("audit_"),
      actor_user_id: actor?.id || null,
      action,
      resource,
      resource_id: resourceId || null,
      details: safeDetails,
      created_at: iso(this.clock),
    }, { create: true });
    await this.store.insert("auditLogs", record);
    await kafkaPublishEvent("audit", { id: record.id, actor_user_id: record.actor_user_id, action: record.action, resource: record.resource, resource_id: record.resource_id, details: record.details, created_at: record.created_at }).catch(() => undefined);
  }

  async audit(actor, options = {}) {
    assertAdmin(actor);
    let rows = await this.store.collection("auditLogs");
    if (options.action) rows = rows.filter((item) => item.action === options.action);
    rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return { items: rows.slice(0, Math.min(MAX_PAGE_SIZE, asInt(options.limit, DEFAULT_PAGE_SIZE))) };
  }

  async health() {
    const state = await this.store.read();
    return { ok: true, schema_version: state.schema_version, updated_at: state.updated_at, collections: Object.fromEntries(Object.entries(state).filter(([key]) => Array.isArray(state[key])).map(([key, value]) => [key, value.length])) };
  }
}
