import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { jwtSecret, signConsoleToken, verifyConsoleToken } from "./console-auth.js";
import type { ConsoleIdentity } from "./console-auth.js";

export interface SessionUser extends ConsoleIdentity {
  status: string;
  deleted_at?: string | null;
  password_hash?: unknown;
  email?: unknown;
  vendor_role?: unknown;
  parent_vendor_id?: unknown;
  agent_id?: unknown;
  login_kinds?: unknown;
  totp_enabled?: unknown;
  totp_bound_at?: unknown;
  totp_secret_enc?: unknown;
  totp_revision?: unknown;
}
export interface SessionRecord {
  id: string;
  user_id: string;
  token_hash: string;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at: string | null;
  updated_at: string;
  auth_binding?: string;
  two_factor_verified_at?: string;
}
export interface SessionRepository {
  transact?<T>(operation: (state: { users: SessionUser[]; sessions: SessionRecord[] }) => T): Promise<T>;
  sessionByTokenHash?(hash: string): Promise<SessionRecord | null>;
  touchSession?(id: string, at: string): Promise<unknown>;
  get(collection: "users", id: string): Promise<SessionUser | null>;
  find(collection: "sessions", predicate: (item: SessionRecord) => boolean): Promise<SessionRecord[]>;
  insert(collection: "sessions", record: SessionRecord): Promise<unknown>;
  update(collection: "sessions", id: string, mutator: (item: SessionRecord) => SessionRecord): Promise<unknown>;
}
class SessionError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
// Coalesce rotation attempts within one process. The database transaction
// below is still authoritative across processes; no positive auth cache exists.
const sessionLedgerState = new WeakMap<SessionRepository, Set<string>>();
function claimSessionEpoch(repository: SessionRepository, digest: string): boolean {
  let ledger = sessionLedgerState.get(repository);
  if (!ledger) { ledger = new Set(); sessionLedgerState.set(repository, ledger); }
  const pending = ledger.has(digest);
  if (!pending) ledger.add(digest);
  return !pending;
}
function releaseSessionEpoch(repository: SessionRepository, digest: string): void {
  const ledger = sessionLedgerState.get(repository);
  ledger?.delete(digest);
  if (ledger?.size === 0) sessionLedgerState.delete(repository);
}

/** Refresh/logout remain revocable. Role and permission decisions always use
 * current user rows, not potentially stale JWT permissions. */
export class ConsoleSessions {
  constructor(private readonly repository: SessionRepository,
    private readonly options: { env: NodeJS.ProcessEnv; clock: () => number; ttlMs: number; requiresTwoFactor?: () => Promise<boolean> }) {}

  credentialBinding(user: SessionUser): string {
    // Bind the session to live credential/privilege state without storing a
    // password hash in the session row. A legitimate change requires login.
    const payload = [user.id, user.role, user.vendor_role ?? null, user.parent_vendor_id ?? null, user.agent_id ?? null,
      [...(user.permissions ?? [])].sort(), user.login_kinds ?? null, user.password_hash ?? null, user.email ?? null,
      user.totp_enabled ?? false, user.totp_bound_at ?? null, user.totp_secret_enc ?? null, user.totp_revision ?? null];
    return createHmac('sha256', jwtSecret(this.options.env)).update(JSON.stringify(payload)).digest('hex');
  }

  private matchesBinding(session: SessionRecord, user: SessionUser): boolean {
    if (typeof session.auth_binding !== 'string' || !/^[0-9a-f]{64}$/.test(session.auth_binding)) return false;
    return timingSafeEqual(Buffer.from(session.auth_binding, 'hex'), Buffer.from(this.credentialBinding(user), 'hex'));
  }

  record(user: SessionUser, token: string, created: number, ttlMs: number): SessionRecord {
    const at = new Date(created).toISOString();
    return { id: randomUUID(), user_id: user.id, token_hash: tokenHash(token), auth_binding: this.credentialBinding(user),
      created_at: at, updated_at: at, last_seen_at: at,
      expires_at: new Date(created + ttlMs).toISOString(), revoked_at: null };
  }

  async create(userId: string, ttlMs = this.options.ttlMs, authenticatedUser?: SessionUser): Promise<string> {
    if (await this.options.requiresTwoFactor?.()) throw new SessionError(403, 'two_factor_required', '请完成 Authenticator 二次验证');
    const user = await this.repository.get("users", userId);
    if (!user) throw new SessionError(404, "user_not_found", "User not found");
    if (user.status !== "active" || user.deleted_at) throw new SessionError(403, "account_unavailable", "Account is not available");
    if (authenticatedUser && this.credentialBinding(authenticatedUser) !== this.credentialBinding(user)) throw new SessionError(401, "invalid_credentials", "Credentials changed during login; sign in again");
    const created = this.options.clock();
    const token = signConsoleToken(user, { env: this.options.env, now: created, ttlMs });
    const record = this.record(user, token, created, ttlMs);
    if (this.repository.transact) {
      await this.repository.transact(state => {
        const current = state.users.find(row => row.id === user.id && row.status === "active" && !row.deleted_at);
        if (!current || !this.matchesBinding(record, current)) throw new SessionError(403, "account_unavailable", "Account is not available");
        state.sessions.push(record);
      });
    } else await this.repository.insert("sessions", record);
    return token;
  }

  async resolve(token: string | null | undefined, touch = false): Promise<SessionUser | null> {
    if (!token) return null;
    let claims;
    try { claims = verifyConsoleToken(token, { env: this.options.env, now: this.options.clock() }); }
    catch { return null; }
    const hash = tokenHash(token);
    const session = this.repository.sessionByTokenHash
      ? await this.repository.sessionByTokenHash(hash)
      : (await this.repository.find("sessions", item => item.token_hash === hash))[0];
    const expiresAt = session ? Date.parse(session.expires_at) : NaN;
    if (!session || session.user_id !== claims.userId || session.revoked_at
      || !Number.isFinite(expiresAt) || expiresAt <= this.options.clock()) return null;
    if (await this.options.requiresTwoFactor?.() && !Number.isFinite(Date.parse(session.two_factor_verified_at ?? ''))) return null;
    if (touch && this.options.clock() - Date.parse(session.last_seen_at) >= 60_000) {
      const at = new Date(this.options.clock()).toISOString();
      if (this.repository.touchSession) await this.repository.touchSession(session.id, at);
      else await this.repository.update("sessions", session.id, item => ({ ...item, last_seen_at: at }));
    }
    const user = await this.repository.get("users", session.user_id);
    if (!user || user.status !== "active" || user.deleted_at || claims.role !== user.role || !this.matchesBinding(session, user)) return null;
    return user;
  }

  async refresh(token: string): Promise<string> {
    const digest = tokenHash(token);
    if (!claimSessionEpoch(this.repository, digest)) throw new SessionError(401, "invalid_token", "Session is already being refreshed");
    try {
      const user = await this.resolve(token);
      if (!user) throw new SessionError(401, "invalid_token", "Invalid or expired token");
      if (!this.repository.transact) {
        await this.revoke(token);
        return await this.create(user.id);
      }
      const created = this.options.clock();
      return await this.repository.transact(state => {
        const previous = state.sessions.find(row => row.token_hash === digest && row.user_id === user.id);
        const current = state.users.find(row => row.id === user.id && row.status === "active" && !row.deleted_at);
        if (!current || !previous || previous.revoked_at || !(Date.parse(previous.expires_at) > created) || !this.matchesBinding(previous, current)) {
          throw new SessionError(401, "invalid_token", "Invalid or expired token");
        }
        const replacement = signConsoleToken(current, { env: this.options.env, now: created, ttlMs: this.options.ttlMs });
        previous.revoked_at = new Date(created).toISOString();
        previous.updated_at = previous.revoked_at;
        state.sessions.push({ ...this.record(current, replacement, created, this.options.ttlMs),
          ...(previous.two_factor_verified_at ? { two_factor_verified_at: previous.two_factor_verified_at } : {}) });
        return replacement;
      });
    } finally { releaseSessionEpoch(this.repository, digest); }
  }

  async revoke(token: string | null | undefined): Promise<boolean> {
    if (!token) return false;
    const hash = tokenHash(token);
    const session = (await this.repository.find("sessions", item => item.token_hash === hash))[0];
    if (!session) return false;
    await this.repository.update("sessions", session.id, item => ({ ...item, revoked_at: new Date(this.options.clock()).toISOString() }));
    return true;
  }
}
