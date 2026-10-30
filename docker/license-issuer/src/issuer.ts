import http from "node:http";
import { createHash, createPrivateKey, createPublicKey, randomBytes, randomUUID, sign as cryptoSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import process from "node:process";
import pg, { type Pool as PgPool } from "pg";
import type { IncomingMessage } from "node:http";

type Environment = NodeJS.ProcessEnv;
type SigningKey = Parameters<typeof createPrivateKey>[0];
type Logger = Pick<Console, "error">;
type JsonObject = Record<string, unknown>;
interface ClientIdentity { customer_id: string; instance_id: string; application_id: string }
interface ClientIdentityInput { customerId?: unknown; instanceId?: unknown; applicationId?: unknown }
interface ActivationCodeInput extends ClientIdentityInput { usersLimit?: unknown; accountsLimit?: unknown; ttlSec?: unknown; licenseTermSec?: unknown }
interface LicenseRow extends ClientIdentity {
  id: string; status: string; users_limit: number | null; accounts_limit: number | null;
  issued_at: Date; expires_at: Date; entitlement_expires_at: Date | null; revoked_at: Date | null;
}
interface ActivationCodeRow extends ClientIdentity { used_at: Date | null; expires_at: Date; entitlement_expires_at: Date; users_limit: number | null; accounts_limit: number | null }
interface RefreshTokenRow { license_id: string; expires_at: Date; revoked_at: Date | null; rotated_at: Date | null }
interface LicenseClaimInput {
  licenseId: string; customerId: string; instanceId?: string | null; applicationId?: string;
  usersLimit: number | null; accountsLimit: number | null; iat?: number; exp?: number;
}
interface LicenseResult { license: string; refresh_token: string; license_id: string; expires_at: string }
interface IssuerOptions { pool?: PgPool; config?: IssuerConfig; privateKey?: SigningKey; logger?: Logger }
/** Mirrors optional JS property access without assuming thrown values are Error. */
function errorProperty(error: unknown, key: string): unknown { return (error as JsonObject | null | undefined)?.[key]; }


const { Pool } = pg;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const integer = (value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback;
};
const b64u = (value: string) => Buffer.from(value).toString("base64url");
const nowSec = () => Math.floor(Date.now() / 1000);
const sha256 = (value: unknown) => createHash("sha256").update(String(value), "utf8").digest("hex");
const json = (value: unknown) => JSON.stringify(value);
const object = (value: unknown): value is JsonObject => value !== null && typeof value === "object" && !Array.isArray(value);

export const configFrom = (env: Environment = process.env) => ({
  host: text(env.ISSUER_HOST) || "0.0.0.0",
  port: integer(env.ISSUER_PORT, 8787, 1, 65535),
  path: `/${text(env.ISSUER_LICENSE_PATH || "/v1/license").replace(/^\/+|\/+$/g, "")}`,
  issuer: text(env.ISSUER_ISSUER) || "http://127.0.0.1:8787",
  audience: text(env.ISSUER_AUDIENCE) || "claude-gateway",
  keyId: text(env.ISSUER_KEY_ID) || "issuer-rs256-1",
  ttlSec: integer(env.ISSUER_LICENSE_TTL_SEC, 30 * 86400, 60, 10 * 365 * 86400),
  defaultLicenseTermSec: integer(env.ISSUER_DEFAULT_LICENSE_TERM_SEC, 365 * 86400, 60, 20 * 365 * 86400),
  activationTtlSec: integer(env.ISSUER_ACTIVATION_TTL_SEC, 24 * 3600, 60, 365 * 86400),
  maxBodyBytes: integer(env.ISSUER_MAX_BODY_BYTES, 64 * 1024, 1024, 1024 * 1024),
  databaseUrl: text(env.ISSUER_DATABASE_URL || env.DATABASE_URL),
  databaseHost: text(env.ISSUER_DATABASE_HOST) || "issuer-postgres",
  databasePort: integer(env.ISSUER_DATABASE_PORT, 5432, 1, 65535),
  databaseName: text(env.ISSUER_DATABASE_NAME) || "license_issuer",
  databaseUser: text(env.ISSUER_DATABASE_USER) || "issuer",
  databasePasswordFile: text(env.ISSUER_DATABASE_PASSWORD_FILE) || "/run/secrets/issuer_database_password",
  privateKeyFile: text(env.ISSUER_SIGNING_PRIVATE_KEY_FILE) || "/run/secrets/license_signing_private_key",
});

export type IssuerConfig = ReturnType<typeof configFrom>;

export async function readSecret(file: string, { required = true } = {}) {
  try { return text(await readFile(file, "utf8")); }
  catch (error) { if (required) throw new Error(`secret_unavailable:${file}`); return ""; }
}

export function signLicense(claims: unknown, privateKey: SigningKey, config: IssuerConfig) {
  const key = validateSigningPrivateKey(privateKey);
  const header = { alg: "RS256", typ: "JWT", kid: config.keyId };
  const encodedHeader = b64u(json(header));
  const encodedClaims = b64u(json(claims));
  const input = `${encodedHeader}.${encodedClaims}`;
  const signature = cryptoSign("RSA-SHA256", Buffer.from(input), key).toString("base64url");
  return `${input}.${signature}`;
}

export function derivePublicKey(privateKey: SigningKey) {
  return createPublicKey(validateSigningPrivateKey(privateKey)).export({ type: "spki", format: "pem" }).toString();
}

export function validateSigningPrivateKey(privateKey: SigningKey) {
  const key = createPrivateKey(privateKey);
  if (key.asymmetricKeyType !== "rsa" || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) {
    throw new Error("issuer_signing_key_must_be_rsa_2048_or_higher");
  }
  return key;
}

export function licenseClaims({ licenseId, customerId, instanceId, applicationId, usersLimit, accountsLimit, iat = nowSec(), exp }: LicenseClaimInput, config: IssuerConfig) {
  return {
    iss: config.issuer,
    aud: config.audience,
    sub: customerId,
    application_id: applicationId || "claude-gateway",
    instance_id: instanceId || null,
    jti: licenseId,
    limits: { users: usersLimit, accounts: accountsLimit },
    ver: 2,
    iat,
    nbf: iat,
    exp: exp ?? iat + config.ttlSec,
  };
}

export const schemaSql = `
CREATE TABLE IF NOT EXISTS issuer_licenses (
  id uuid PRIMARY KEY,
  customer_id text NOT NULL,
  instance_id text,
  application_id text NOT NULL DEFAULT 'claude-gateway',
  users_limit integer,
  accounts_limit integer,
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  entitlement_expires_at timestamptz,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked','expired')),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS issuer_licenses_customer_idx ON issuer_licenses(customer_id);
CREATE TABLE IF NOT EXISTS issuer_clients (
  id uuid PRIMARY KEY,
  customer_id text NOT NULL,
  instance_id text NOT NULL,
  application_id text NOT NULL,
  api_key_hash char(64) NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS issuer_clients_active_instance_idx ON issuer_clients(customer_id,instance_id,application_id) WHERE status='active';
CREATE TABLE IF NOT EXISTS issuer_activation_codes (
  code_hash char(64) PRIMARY KEY,
  customer_id text NOT NULL,
  instance_id text,
  application_id text NOT NULL DEFAULT 'claude-gateway',
  users_limit integer,
  accounts_limit integer,
  entitlement_expires_at timestamptz,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS issuer_refresh_tokens (
  token_hash char(64) PRIMARY KEY,
  license_id uuid NOT NULL REFERENCES issuer_licenses(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  rotated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS issuer_refresh_license_idx ON issuer_refresh_tokens(license_id);
ALTER TABLE issuer_licenses ADD COLUMN IF NOT EXISTS entitlement_expires_at timestamptz;
UPDATE issuer_licenses SET entitlement_expires_at=expires_at WHERE entitlement_expires_at IS NULL;
ALTER TABLE issuer_licenses ALTER COLUMN entitlement_expires_at SET NOT NULL;
ALTER TABLE issuer_activation_codes ADD COLUMN IF NOT EXISTS entitlement_expires_at timestamptz;
UPDATE issuer_activation_codes SET entitlement_expires_at=expires_at + interval '365 days' WHERE entitlement_expires_at IS NULL;
ALTER TABLE issuer_activation_codes ALTER COLUMN entitlement_expires_at SET NOT NULL;
`;

async function ensureSchema(pool: PgPool) { await pool.query(schemaSql); }

function normalizeLimit(value: unknown, name: string) {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0 || n > 2147483647) throw Object.assign(new Error(`${name}_invalid`), { status: 400, code: `${name}_invalid` });
  return n;
}

function bad(code: string, status = 400) { return Object.assign(new Error(code), { status, code }); }
function parsePath(pathname: string, base: string) {
  if (pathname === base) return "license";
  if (pathname === `${base}/status`) return "status";
  return null;
}

function publicLicenseRow(row: LicenseRow | null | undefined) {
  if (!row) return null;
  return { license_id: row.id, customer_id: row.customer_id, instance_id: row.instance_id, application_id: row.application_id,
    status: row.status, users_limit: row.users_limit, accounts_limit: row.accounts_limit,
    issued_at: new Date(row.issued_at).toISOString(), expires_at: new Date(row.expires_at).toISOString(),
    entitlement_expires_at: row.entitlement_expires_at ? new Date(row.entitlement_expires_at).toISOString() : null,
    revoked_at: row.revoked_at ? new Date(row.revoked_at).toISOString() : null };
}

export const activationCodeHash = (value: unknown) => sha256(value);

function validInstanceId(value: unknown) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function normalizeClientIdentity({ customerId, instanceId, applicationId = "claude-gateway" }: ClientIdentityInput = {}) {
  const customer = text(customerId), instance = text(instanceId), application = text(applicationId) || "claude-gateway";
  if (!customer || customer.length > 256) throw bad("customer_id_invalid");
  if (!validInstanceId(instance)) throw bad("instance_id_invalid");
  if (application.length > 256) throw bad("application_id_invalid");
  return { customer, instance, application };
}

export async function createClientCredential(pool: PgPool, identity: ClientIdentityInput) {
  const { customer, instance, application } = normalizeClientIdentity(identity);
  const apiKey = `gwk_${randomBytes(32).toString("base64url")}`;
  try {
    await pool.query("INSERT INTO issuer_clients (id,customer_id,instance_id,application_id,api_key_hash) VALUES ($1,$2,$3,$4,$5)", [randomUUID(), customer, instance, application, sha256(apiKey)]);
  } catch (error) {
    if (errorProperty(error, "code") === "23505") throw bad("client_credential_already_exists", 409);
    throw error;
  }
  return { api_key: apiKey, customer_id: customer, instance_id: instance, application_id: application };
}

export async function rotateClientCredential(pool: PgPool, identity: ClientIdentityInput) {
  const { customer, instance, application } = normalizeClientIdentity(identity);
  const apiKey = `gwk_${randomBytes(32).toString("base64url")}`;
  const result = await pool.query("UPDATE issuer_clients SET api_key_hash=$4,updated_at=now() WHERE customer_id=$1 AND instance_id=$2 AND application_id=$3 AND status='active' RETURNING id", [customer, instance, application, sha256(apiKey)]);
  if (!result.rowCount) throw bad("client_credential_not_found", 404);
  return { api_key: apiKey, customer_id: customer, instance_id: instance, application_id: application };
}

export async function revokeClientCredential(pool: PgPool, identity: ClientIdentityInput) {
  const { customer, instance, application } = normalizeClientIdentity(identity);
  const result = await pool.query("UPDATE issuer_clients SET status='revoked',revoked_at=now(),updated_at=now() WHERE customer_id=$1 AND instance_id=$2 AND application_id=$3 AND status='active' RETURNING id", [customer, instance, application]);
  if (!result.rowCount) throw bad("client_credential_not_found", 404);
  return { customer_id: customer, instance_id: instance, application_id: application, status: "revoked" };
}

export async function createActivationCode(pool: PgPool, { customerId, instanceId = null, applicationId = "claude-gateway", usersLimit = null, accountsLimit = null, ttlSec = 86400, licenseTermSec = 365 * 86400 }: ActivationCodeInput = {}) {
  const customer = text(customerId);
  if (!customer || customer.length > 256) throw bad("customer_id_invalid");
  const instance = text(instanceId);
  if (!validInstanceId(instance)) throw bad("instance_id_invalid");
  const application = text(applicationId) || "claude-gateway";
  if (application.length > 256) throw bad("application_id_invalid");
  const code = `lic_${randomBytes(24).toString("base64url")}`;
  const expires = new Date(Date.now() + integer(ttlSec, 86400, 60, 365 * 86400) * 1000);
  const entitlementExpires = new Date(Date.now() + integer(licenseTermSec, 365 * 86400, 60, 20 * 365 * 86400) * 1000);
  if (entitlementExpires <= expires) throw bad("license_term_must_exceed_activation_code_ttl");
  await pool.query("INSERT INTO issuer_activation_codes (code_hash,customer_id,instance_id,application_id,users_limit,accounts_limit,entitlement_expires_at,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [activationCodeHash(code), customer, instance, application, normalizeLimit(usersLimit, "users"), normalizeLimit(accountsLimit, "accounts"), entitlementExpires, expires]);
  return { code, expires_at: expires.toISOString(), entitlement_expires_at: entitlementExpires.toISOString() };
}

export async function revokeIssuerLicense(pool: PgPool, id: unknown) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id || ""))) throw bad("license_id_invalid");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query("UPDATE issuer_licenses SET status='revoked', revoked_at=now() WHERE id=$1 AND status='active' RETURNING id", [id]);
    if (!result.rowCount) throw bad("license_not_active_or_not_found", 404);
    await client.query("UPDATE issuer_refresh_tokens SET revoked_at=now() WHERE license_id=$1 AND revoked_at IS NULL", [id]);
    await client.query("COMMIT");
    return { license_id: id, status: "revoked" };
  } catch (error) { try { await client.query("ROLLBACK"); } catch {} throw error; }
  finally { client.release(); }
}

export class LicenseIssuer {
  readonly pool: PgPool;
  readonly config: IssuerConfig;
  readonly privateKey: SigningKey;
  readonly logger: Logger;
  constructor({ pool, config, privateKey, logger = console }: IssuerOptions = {}) {
    if (!pool || !config || !privateKey) throw new TypeError("LicenseIssuer requires pool/config/privateKey");
    this.pool = pool; this.config = config; this.privateKey = privateKey; this.logger = logger;
  }

  async authenticate(apiKey: unknown) {
    const secret = text(apiKey);
    if (!secret || secret.length > 256) return null;
    const result = await this.pool.query<ClientIdentity>("SELECT customer_id,instance_id,application_id FROM issuer_clients WHERE api_key_hash=$1 AND status='active'", [sha256(secret)]);
    return result.rows[0] || null;
  }

  async status(jti: unknown, clientIdentity: ClientIdentity | null) {
    const id = text(jti);
    if (!validInstanceId(id) || !clientIdentity) return { active: false, status: "not_found", expires_at: null, license_id: null };
    const result = await this.pool.query<LicenseRow>("SELECT * FROM issuer_licenses WHERE id=$1 AND customer_id=$2 AND instance_id=$3 AND application_id=$4", [id, clientIdentity.customer_id, clientIdentity.instance_id, clientIdentity.application_id]);
    let row = result.rows[0];
    if (!row) return { active: false, status: "not_found", expires_at: null, license_id: null };
    const expired = row.status === "active" && new Date(row.expires_at).getTime() <= Date.now();
    if (expired) {
      // Expiry is a compare-and-set. If a concurrent revoke/renew wins the
      // race, the UPDATE affects zero rows and the authoritative row is read
      // again rather than incorrectly returning `expired`.
      const updated = await this.pool.query<Pick<LicenseRow, "status">>("UPDATE issuer_licenses SET status='expired' WHERE id=$1 AND customer_id=$2 AND instance_id=$3 AND application_id=$4 AND status='active' AND expires_at <= now() RETURNING status", [id, clientIdentity.customer_id, clientIdentity.instance_id, clientIdentity.application_id]);
      if (updated.rows?.[0]?.status) row.status = updated.rows[0].status;
      else {
        const current = (await this.pool.query<LicenseRow>("SELECT * FROM issuer_licenses WHERE id=$1 AND customer_id=$2 AND instance_id=$3 AND application_id=$4", [id, clientIdentity.customer_id, clientIdentity.instance_id, clientIdentity.application_id])).rows[0];
        row = current || { ...row, status: "not_found" };
      }
    }
    return { active: row.status === "active", status: row.status, expires_at: new Date(row.expires_at).toISOString(), license_id: row.id };
  }

  async activate(code: unknown, clientIdentity: ClientIdentity | null): Promise<LicenseResult> {
    if (!clientIdentity) throw bad("client_credential_invalid", 401);
    const codeHash = sha256(code); const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const found = (await client.query<ActivationCodeRow>("SELECT * FROM issuer_activation_codes WHERE code_hash=$1 FOR UPDATE", [codeHash])).rows[0];
      if (!found || found.used_at) throw bad("activation_code_invalid", 401);
      if (new Date(found.expires_at).getTime() <= Date.now()) throw bad("activation_code_expired", 401);
      if (found.customer_id !== clientIdentity.customer_id || found.instance_id !== clientIdentity.instance_id || found.application_id !== clientIdentity.application_id) throw bad("activation_code_binding_mismatch", 403);
      const id = randomUUID(); const issued = nowSec();
      const entitlementExpiry = Math.floor(new Date(found.entitlement_expires_at).getTime() / 1000);
      if (!Number.isSafeInteger(entitlementExpiry) || entitlementExpiry <= issued) throw bad("license_entitlement_expired", 403);
      const expires = Math.min(issued + this.config.ttlSec, entitlementExpiry);
      const claims = licenseClaims({ licenseId: id, customerId: found.customer_id, instanceId: found.instance_id, applicationId: found.application_id, usersLimit: found.users_limit, accountsLimit: found.accounts_limit, iat: issued, exp: expires }, this.config);
      const signed = signLicense(claims, this.privateKey, this.config); const refresh = `rfr_${randomBytes(32).toString("base64url")}`;
      await client.query("INSERT INTO issuer_licenses (id,customer_id,instance_id,application_id,users_limit,accounts_limit,issued_at,expires_at,entitlement_expires_at) VALUES ($1,$2,$3,$4,$5,$6,to_timestamp($7),to_timestamp($8),to_timestamp($9))", [id, found.customer_id, found.instance_id, found.application_id, found.users_limit, found.accounts_limit, issued, expires, entitlementExpiry]);
      await client.query("INSERT INTO issuer_refresh_tokens (token_hash,license_id,expires_at) VALUES ($1,$2,to_timestamp($3))", [sha256(refresh), id, expires]);
      await client.query("UPDATE issuer_activation_codes SET used_at=now() WHERE code_hash=$1", [codeHash]);
      await client.query("COMMIT");
      return { license: signed, refresh_token: refresh, license_id: id, expires_at: new Date(expires * 1000).toISOString() };
    } catch (error) { try { await client.query("ROLLBACK"); } catch {} throw error; }
    finally { client.release(); }
  }

  async refresh(token: unknown, clientIdentity: ClientIdentity | null): Promise<LicenseResult | { _error: string }> {
    if (!clientIdentity) throw bad("client_credential_invalid", 401);
    const client = await this.pool.connect();
    let expired = false;
    try {
      await client.query("BEGIN");
      const tokenHash = sha256(token);
      // Always lock in the same order as revoke: license row, then token row.
      // This avoids a refresh/revoke deadlock and lets the revoke transaction
      // decide which operation wins atomically.
      const tokenRef = (await client.query<Pick<RefreshTokenRow, "license_id">>("SELECT license_id FROM issuer_refresh_tokens WHERE token_hash=$1", [tokenHash])).rows[0];
      if (!tokenRef) throw bad("refresh_token_invalid", 401);
      const license = (await client.query<LicenseRow>("SELECT * FROM issuer_licenses WHERE id=$1 FOR UPDATE", [tokenRef.license_id])).rows[0];
      const found = (await client.query<RefreshTokenRow>("SELECT * FROM issuer_refresh_tokens WHERE token_hash=$1 AND license_id=$2 FOR UPDATE", [tokenHash, tokenRef.license_id])).rows[0];
      if (!license || license.customer_id !== clientIdentity.customer_id || license.instance_id !== clientIdentity.instance_id || license.application_id !== clientIdentity.application_id) throw bad("refresh_token_invalid", 401);
      if (!license || license.status !== "active") throw bad(`license_${license?.status || "not_found"}`, 403);
      if (!found || found.revoked_at || found.rotated_at) throw bad("refresh_token_invalid", 401);
      if (new Date(license.expires_at).getTime() <= Date.now() || new Date(found.expires_at).getTime() <= Date.now()) {
        await client.query("UPDATE issuer_licenses SET status='expired' WHERE id=$1 AND status='active'", [license.id]);
        await client.query("UPDATE issuer_refresh_tokens SET revoked_at=now() WHERE license_id=$1 AND revoked_at IS NULL", [license.id]);
        await client.query("COMMIT"); expired = true;
      }
      if (expired) return { _error: "license_expired" };
      const issued = nowSec();
      const entitlementExpiry = Math.floor(new Date(license.entitlement_expires_at || license.expires_at).getTime() / 1000);
      if (!Number.isSafeInteger(entitlementExpiry) || entitlementExpiry <= issued) {
        await client.query("UPDATE issuer_licenses SET status='expired' WHERE id=$1 AND status='active'", [license.id]);
        await client.query("UPDATE issuer_refresh_tokens SET revoked_at=now() WHERE license_id=$1 AND revoked_at IS NULL", [license.id]);
        await client.query("COMMIT");
        return { _error: "license_expired" };
      }
      const expires = Math.min(issued + this.config.ttlSec, entitlementExpiry); const refresh = `rfr_${randomBytes(32).toString("base64url")}`;
      const signed = signLicense(licenseClaims({ licenseId: license.id, customerId: license.customer_id, instanceId: license.instance_id, applicationId: license.application_id, usersLimit: license.users_limit, accountsLimit: license.accounts_limit, iat: issued, exp: expires }, this.config), this.privateKey, this.config);
      await client.query("UPDATE issuer_refresh_tokens SET rotated_at=now() WHERE token_hash=$1", [sha256(token)]);
      await client.query("UPDATE issuer_licenses SET issued_at=to_timestamp($2), expires_at=to_timestamp($3) WHERE id=$1", [license.id, issued, expires]);
      await client.query("INSERT INTO issuer_refresh_tokens (token_hash,license_id,expires_at) VALUES ($1,$2,to_timestamp($3))", [sha256(refresh), license.id, expires]);
      await client.query("COMMIT");
      return { license: signed, refresh_token: refresh, license_id: license.id, expires_at: new Date(expires * 1000).toISOString() };
    } catch (error) { try { await client.query("ROLLBACK"); } catch {} throw error; }
    finally { client.release(); }
  }

  async handle(pathname: string, method: string | undefined, body: JsonObject, clientIdentity: ClientIdentity | null) {
    const route = parsePath(pathname, this.config.path);
    if (method === "GET" && pathname === "/healthz") {
      // This is a readiness check, not just a process liveness check. Returning
      // 200 while PostgreSQL is unavailable makes Docker/Caddy route customer
      // activations into a service that cannot persist them.
      try {
        await this.pool.query("SELECT 1");
        return { status: 200, body: { ok: true, service: "license-issuer", database: "ready" } };
      } catch {
        return { status: 503, body: { ok: false, service: "license-issuer", database: "unavailable" } };
      }
    }
    if (method === "GET" && pathname === "/public-key") return { status: 200, body: { algorithm: "RS256", key_id: this.config.keyId, issuer: this.config.issuer, audience: this.config.audience, public_key: await this.publicKey() } };
    if (!route) return { status: 404, body: { error: "not_found" } };
    if (route === "status") {
      if (method !== "POST") return { status: 405, body: { error: "method_not_allowed" } };
      if (!text(body?.jti)) throw bad("jti_required");
      return { status: 200, body: await this.status(body.jti, clientIdentity) };
    }
    if (method !== "POST") return { status: 405, body: { error: "method_not_allowed" } };
    if (text(body?.authorization_code)) return { status: 200, body: await this.activate(text(body.authorization_code), clientIdentity) };
    if (text(body?.refresh_token)) {
      const result = await this.refresh(text(body.refresh_token), clientIdentity);
      if ("_error" in result && result._error) throw bad(result._error, 403);
      return { status: 200, body: result };
    }
    throw bad("authorization_code_or_refresh_token_required");
  }

  async publicKey() {
    return derivePublicKey(this.privateKey);
  }
}

async function bodyOf(req: IncomingMessage, max: number) {
  const chunks: Buffer[] = []; let size = 0;
  for await (const raw of req) { const chunk = raw as Buffer; size += chunk.length; if (size > max) throw bad("payload_too_large", 413); chunks.push(chunk); }
  if (!size) return {};
  try { const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8")); if (!object(body)) throw Error(); return body; } catch { throw bad("invalid_json"); }
}

export async function startServer({ env = process.env, logger = console }: { env?: Environment; logger?: Logger } = {}) {
  const config = configFrom(env); const databasePassword = await readSecret(config.databasePasswordFile, { required: !config.databaseUrl });
  const pool = new Pool({ ...(config.databaseUrl ? { connectionString: config.databaseUrl } : { host: config.databaseHost, port: config.databasePort, database: config.databaseName, user: config.databaseUser, password: databasePassword }), max: integer(env.ISSUER_PG_POOL_MAX, 10, 1, 50), connectionTimeoutMillis: integer(env.ISSUER_PG_CONNECTION_TIMEOUT_MS, 5000, 100, 60_000), ssl: env.ISSUER_PG_SSL === "true" ? { rejectUnauthorized: env.ISSUER_PG_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined });
  // node-postgres emits an EventEmitter `error` for an idle connection lost
  // during a database restart/outage. Without a listener that event is
  // process-fatal, defeating the readiness endpoint's 503 behavior and
  // forcing a tight Docker restart loop while DNS/DB recovers.
  pool.on("error", error => logger.error?.("issuer PostgreSQL pool error", errorProperty(error, "code") || "database_error"));
  await ensureSchema(pool); const privateKey = await readSecret(config.privateKeyFile); validateSigningPrivateKey(privateKey);
  const issuer = new LicenseIssuer({ pool, config, privateKey, logger });
  const server = createIssuerHttpServer({ issuer, logger });
  await new Promise<void>(resolve => server.listen(config.port, config.host, resolve));
  const close = async () => { await new Promise<Error | undefined>(resolve => server.close(resolve)); await pool.end(); };
  return { server, pool, issuer, config, close };
}

export function createIssuerHttpServer({ issuer, logger = console }: { issuer: LicenseIssuer; logger?: Logger }) {
  const server = http.createServer(async (req, res) => {
    const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const isPublic = req.method === "GET" && ["/healthz", "/public-key"].includes(url.pathname);
      const authorization = String(req.headers.authorization || "");
      const provided = /^Bearer\s+/i.test(authorization) ? authorization.replace(/^Bearer\s+/i, "") : "";
      const clientIdentity = isPublic ? null : await issuer.authenticate(provided);
      if (!isPublic && !clientIdentity) return res.writeHead(401, headers).end(JSON.stringify({ error: "unauthorized" }));
      const body = req.method === "POST" ? await bodyOf(req, issuer.config.maxBodyBytes) : {};
      const result = await issuer.handle(url.pathname, req.method, body, clientIdentity);
      res.writeHead(result.status, { ...headers, ...(result.status === 405 ? { allow: "POST" } : {}) }).end(JSON.stringify(result.body));
    } catch (error) {
      const rawStatus = errorProperty(error, "status");
      const status = Number.isInteger(rawStatus) ? rawStatus as number : 500;
      res.writeHead(status, headers).end(JSON.stringify({ error: errorProperty(error, "code") || "issuer_error" }));
      if (status >= 500) logger.error?.("issuer request failed", errorProperty(error, "code") || errorProperty(error, "message"));
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

async function createCode(argv: string[], env: Environment = process.env) {
  const config = configFrom(env); const databasePassword = await readSecret(config.databasePasswordFile, { required: !config.databaseUrl });
  const pool = new Pool({ ...(config.databaseUrl ? { connectionString: config.databaseUrl } : { host: config.databaseHost, port: config.databasePort, database: config.databaseName, user: config.databaseUser, password: databasePassword }) }); await ensureSchema(pool);
  const value = (name: string) => { const idx = argv.indexOf(`--${name}`); return idx >= 0 ? text(argv[idx + 1]) : ""; };
  const identity = normalizeClientIdentity({ customerId: value("customer-id"), instanceId: value("instance-id"), applicationId: value("application-id") || "claude-gateway" });
  try {
    const client = await pool.query("SELECT id FROM issuer_clients WHERE customer_id=$1 AND instance_id=$2 AND application_id=$3 AND status='active'", [identity.customer, identity.instance, identity.application]);
    if (!client.rowCount) throw bad("client_credential_not_found", 404);
    const created = await createActivationCode(pool, { customerId: identity.customer, instanceId: identity.instance, applicationId: identity.application, usersLimit: value("users"), accountsLimit: value("accounts"), ttlSec: value("ttl-sec") || config.activationTtlSec, licenseTermSec: value("license-term-sec") || config.defaultLicenseTermSec });
    process.stdout.write(`${JSON.stringify(created)}\n`);
  } finally { await pool.end(); }
}

async function provisionClient(argv: string[], env: Environment = process.env, action = "create") {
  const config = configFrom(env); const databasePassword = await readSecret(config.databasePasswordFile, { required: !config.databaseUrl });
  const pool = new Pool({ ...(config.databaseUrl ? { connectionString: config.databaseUrl } : { host: config.databaseHost, port: config.databasePort, database: config.databaseName, user: config.databaseUser, password: databasePassword }) }); await ensureSchema(pool);
  const value = (name: string) => { const idx = argv.indexOf(`--${name}`); return idx >= 0 ? text(argv[idx + 1]) : ""; };
  try {
    const identity = { customerId: value("customer-id"), instanceId: value("instance-id"), applicationId: value("application-id") || "claude-gateway" };
    const result = action === "rotate" ? await rotateClientCredential(pool, identity) : action === "revoke" ? await revokeClientCredential(pool, identity) : await createClientCredential(pool, identity);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } finally { await pool.end(); }
}

async function revokeLicense(argv: string[], env: Environment = process.env) {
  const config = configFrom(env); const databasePassword = await readSecret(config.databasePasswordFile, { required: !config.databaseUrl });
  const pool = new Pool({ ...(config.databaseUrl ? { connectionString: config.databaseUrl } : { host: config.databaseHost, port: config.databasePort, database: config.databaseName, user: config.databaseUser, password: databasePassword }) }); await ensureSchema(pool);
  const index = argv.indexOf("--license-id"); const id = index >= 0 ? text(argv[index + 1]) : "";
  try { const result = await revokeIssuerLicense(pool, id); process.stdout.write(`${result.status} ${result.license_id}\n`); }
  finally { await pool.end(); }
}

async function listLicenses(env: Environment = process.env) {
  const config = configFrom(env); const databasePassword = await readSecret(config.databasePasswordFile, { required: !config.databaseUrl });
  const pool = new Pool({ ...(config.databaseUrl ? { connectionString: config.databaseUrl } : { host: config.databaseHost, port: config.databasePort, database: config.databaseName, user: config.databaseUser, password: databasePassword }) }); await ensureSchema(pool);
  try {
    const result = await pool.query<LicenseRow>("SELECT id,customer_id,instance_id,application_id,status,users_limit,accounts_limit,issued_at,expires_at,entitlement_expires_at,revoked_at FROM issuer_licenses ORDER BY created_at DESC LIMIT 1000");
    process.stdout.write(`${JSON.stringify(result.rows.map(publicLicenseRow), null, 2)}\n`);
  } finally { await pool.end(); }
}

export function runIssuerCli(): void {
  const command = process.argv[2];
  if (command === "create-code") createCode(process.argv.slice(3)).catch(error => { console.error(error.message); process.exitCode = 1; });
  else if (command === "provision-client") provisionClient(process.argv.slice(3)).catch(error => { console.error(error.message); process.exitCode = 1; });
  else if (command === "rotate-client") provisionClient(process.argv.slice(3), process.env, "rotate").catch(error => { console.error(error.message); process.exitCode = 1; });
  else if (command === "revoke-client") provisionClient(process.argv.slice(3), process.env, "revoke").catch(error => { console.error(error.message); process.exitCode = 1; });
  else if (command === "revoke") revokeLicense(process.argv.slice(3)).catch(error => { console.error(error.message); process.exitCode = 1; });
  else if (command === "list") listLicenses().catch(error => { console.error(error.message); process.exitCode = 1; });
  else startServer().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
}

if (import.meta.url === `file://${process.argv[1]}`) runIssuerCli();
