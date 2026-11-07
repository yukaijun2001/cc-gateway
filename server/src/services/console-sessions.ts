import { createHash, randomUUID } from "node:crypto";
import { signConsoleToken, verifyConsoleToken } from "./console-auth.js";
import type { ConsoleIdentity } from "./console-auth.js";

export interface SessionUser extends ConsoleIdentity {
  status: string;
  deleted_at?: string | null;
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
}
export interface SessionRepository {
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

/** Refresh/logout remain revocable. Role and permission decisions always use
 * current user rows, not potentially stale JWT permissions. */
export class ConsoleSessions {
  constructor(private readonly repository: SessionRepository,
    private readonly options: { env: NodeJS.ProcessEnv; clock: () => number; ttlMs: number }) {}

  record(userId: string, token: string, created: number, ttlMs: number): SessionRecord {
    const at = new Date(created).toISOString();
    return { id: randomUUID(), user_id: userId, token_hash: tokenHash(token),
      created_at: at, updated_at: at, last_seen_at: at,
      expires_at: new Date(created + ttlMs).toISOString(), revoked_at: null };
  }

  async create(userId: string, ttlMs = this.options.ttlMs): Promise<string> {
    const user = await this.repository.get("users", userId);
    if (!user) throw new SessionError(404, "user_not_found", "User not found");
    const created = this.options.clock();
    const token = signConsoleToken(user, { env: this.options.env, now: created, ttlMs });
    await this.repository.insert("sessions", this.record(user.id, token, created, ttlMs));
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
    if (touch && this.options.clock() - Date.parse(session.last_seen_at) >= 60_000) {
      const at = new Date(this.options.clock()).toISOString();
      if (this.repository.touchSession) await this.repository.touchSession(session.id, at);
      else await this.repository.update("sessions", session.id, item => ({ ...item, last_seen_at: at }));
    }
    const user = await this.repository.get("users", session.user_id);
    if (!user || user.status !== "active" || user.deleted_at) return null;
    return user;
  }

  async refresh(token: string): Promise<string> {
    const user = await this.resolve(token);
    if (!user) throw new SessionError(401, "invalid_token", "Invalid or expired token");
    await this.revoke(token);
    return this.create(user.id);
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
