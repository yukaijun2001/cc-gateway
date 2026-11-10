import { createHash, createSecretKey, randomBytes, randomUUID, type KeyObject } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export interface ConsoleIdentity {
  id: string;
  username: string;
  role: string;
  permissions?: string[];
}
export interface ConsoleClaims extends jwt.JwtPayload {
  userId: string;
  username: string;
  role: string;
  permissions: string[];
  iat: number;
  exp: number;
  jti: string;
}
export class AuthenticationError extends Error {
  readonly status = 401;
  readonly code = "invalid_token";
  constructor() { super("Invalid or expired token"); }
}

// Only local development gets a process-local random secret. Production never
// falls back to a default key, including when no login request has arrived yet.
const developmentSecret = randomBytes(48).toString("base64url");
// A bounded key schedule shared by signing and verification. Rotation replaces
// the previous key; tokens, identities and permission decisions are not cached.
const sessionKeyState: { commitment: string; key: KeyObject | null } = { commitment: "", key: null };
const passwordWorkState = { active: 0, maximum: 32 };
async function withPasswordWork<T>(operation: () => Promise<T>): Promise<T> {
  if (passwordWorkState.active >= passwordWorkState.maximum) throw Object.assign(new Error("Authentication service is busy"), { statusCode: 503 });
  passwordWorkState.active += 1;
  try { return await operation(); }
  finally { passwordWorkState.active -= 1; }
}
function commitSessionKey(secret: string, commitment: string): KeyObject {
  sessionKeyState.key = createSecretKey(Buffer.from(secret, "utf8"));
  sessionKeyState.commitment = commitment;
  return sessionKeyState.key;
}
function resolveSessionKey(env?: NodeJS.ProcessEnv): KeyObject {
  const secret = jwtSecret(env);
  const commitment = createHash("sha256").update(secret).digest("hex");
  if (!sessionKeyState.key || sessionKeyState.commitment !== commitment) return commitSessionKey(secret, commitment);
  return sessionKeyState.key;
}
export function jwtSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.JWT_SECRET?.trim();
  if (configured) {
    if (Buffer.byteLength(configured) < 32) throw new Error("JWT_SECRET must contain at least 32 bytes");
    return configured;
  }
  if (env.NODE_ENV === "production") throw new Error("JWT_SECRET is required in production");
  return developmentSecret;
}

export function signConsoleToken(identity: ConsoleIdentity, options: {
  env?: NodeJS.ProcessEnv; now?: number; ttlMs?: number;
} = {}): string {
  const issued = Math.floor((options.now ?? Date.now()) / 1000);
  const lifetime = Math.max(1, Math.ceil((options.ttlMs ?? 7 * 86400_000) / 1000));
  return jwt.sign({
    userId: identity.id,
    username: identity.username,
    role: identity.role,
    permissions: Array.isArray(identity.permissions) ? identity.permissions : [],
    iat: issued,
    exp: issued + lifetime,
    jti: randomUUID(),
  }, resolveSessionKey(options.env), { algorithm: "HS256" });
}

export function verifyConsoleToken(token: unknown, options: {
  env?: NodeJS.ProcessEnv; now?: number;
} = {}): ConsoleClaims {
  const secret = resolveSessionKey(options.env);
  try {
    if (typeof token !== "string" || token.length > 16384) throw new AuthenticationError();
    const value = jwt.verify(token, secret, {
      algorithms: ["HS256"], clockTimestamp: Math.floor((options.now ?? Date.now()) / 1000),
    });
    if (typeof value === "string"
      || typeof value.userId !== "string" || !value.userId
      || typeof value.username !== "string" || !value.username
      || typeof value.role !== "string" || !value.role
      || !Array.isArray(value.permissions) || !value.permissions.every((permission: unknown) => typeof permission === "string")
      || typeof value.jti !== "string" || !value.jti
      || !Number.isSafeInteger(value.iat) || !Number.isSafeInteger(value.exp)
      || Number(value.exp) <= Number(value.iat)
      || Number(value.iat) > Math.floor((options.now ?? Date.now()) / 1000) + 30) throw new AuthenticationError();
    return value as ConsoleClaims;
  } catch {
    throw new AuthenticationError();
  }
}

export async function createPasswordHash(password: string): Promise<string> {
  if (Buffer.byteLength(password, "utf8") > 72) throw new RangeError("Password must not exceed 72 UTF-8 bytes");
  return withPasswordWork(() => bcrypt.hash(password, 12));
}
export async function checkPassword(password: unknown, hash: unknown): Promise<boolean> {
  if (typeof password !== "string" || typeof hash !== "string"
    || Buffer.byteLength(password, "utf8") > 72 || !/^\$2[ab]\$\d{2}\$/.test(hash)) return false;
  return withPasswordWork(async () => {
    try { return await bcrypt.compare(password, hash); } catch { return false; }
  });
}
