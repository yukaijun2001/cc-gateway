import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify, createPublicKey } from "node:crypto";
import {
  configFrom, LicenseIssuer, activationCodeHash, createActivationCode, createClientCredential,
  createIssuerHttpServer, derivePublicKey, licenseClaims, revokeClientCredential,
  revokeIssuerLicense, rotateClientCredential, signLicense, schemaSql, validateSigningPrivateKey,
} from "../issuer.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const cfg = configFrom({ ISSUER_ISSUER: "https://issuer.test", ISSUER_AUDIENCE: "claude-gateway", ISSUER_LICENSE_PATH: "/v1/license", ISSUER_LICENSE_TTL_SEC: "3600" });
const customer = "customer-1";
const instance = "4f0c9c41-8e8f-4e15-b52b-2c4e72f45f91";
const otherInstance = "6b70a4c0-7f79-4abe-9e4b-11ea10c41234";
const identity = { customer_id: customer, instance_id: instance, application_id: "claude-gateway" };
const identityArg = { customerId: customer, instanceId: instance, applicationId: "claude-gateway" };

function signedClaims(compact) {
  const [header, payload, signature] = compact.split(".");
  const verifier = createVerify("RSA-SHA256"); verifier.update(`${header}.${payload}`); verifier.end();
  assert.equal(verifier.verify(publicKey, Buffer.from(signature, "base64url")), true);
  return JSON.parse(Buffer.from(payload, "base64url"));
}

function activationHarness() {
  const state = { codes: new Map(), licenses: new Map(), tokens: new Map() };
  const pool = {
    async query(sql, params = []) {
      if (sql === "SELECT 1") return { rows: [{ "?column?": 1 }], rowCount: 1 };
      if (sql.startsWith("INSERT INTO issuer_activation_codes")) {
        const [code_hash, customer_id, instance_id, application_id, users_limit, accounts_limit, entitlement_expires_at, expires_at] = params;
        state.codes.set(code_hash, { code_hash, customer_id, instance_id, application_id, users_limit, accounts_limit, entitlement_expires_at, expires_at });
        return { rows: [], rowCount: 1 };
      }
      if (sql.startsWith("SELECT customer_id,instance_id,application_id FROM issuer_clients")) return { rows: [identity] };
      if (sql.startsWith("SELECT * FROM issuer_licenses")) {
        const row = state.licenses.get(params[0]);
        if (sql.includes("customer_id=$2")) return { rows: row && row.customer_id === params[1] && row.instance_id === params[2] && row.application_id === params[3] ? [{ ...row }] : [] };
        return { rows: row ? [{ ...row }] : [] };
      }
      if (sql.startsWith("UPDATE issuer_licenses SET status='expired'")) {
        const row = state.licenses.get(params[0]);
        if (row && row.expires_at <= new Date()) { row.status = "expired"; return { rows: [{ status: "expired" }] }; }
        return { rows: [] };
      }
      throw Error(`unexpected pool SQL: ${sql}`);
    },
    async connect() {
      return {
        async query(sql, params = []) {
          if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [] };
          if (sql.startsWith("SELECT * FROM issuer_activation_codes")) { const row = state.codes.get(params[0]); return { rows: row ? [{ ...row }] : [] }; }
          if (sql.startsWith("INSERT INTO issuer_licenses")) {
            const [id, customer_id, instance_id, application_id, users_limit, accounts_limit, issued, expires, entitlement] = params;
            state.licenses.set(id, { id, customer_id, instance_id, application_id, users_limit, accounts_limit, issued_at: new Date(issued * 1000), expires_at: new Date(expires * 1000), entitlement_expires_at: new Date(entitlement * 1000), status: "active" });
            return { rows: [], rowCount: 1 };
          }
          if (sql.startsWith("INSERT INTO issuer_refresh_tokens")) { const [token_hash, license_id, expires] = params; state.tokens.set(token_hash, { token_hash, license_id, expires_at: new Date(expires * 1000) }); return { rows: [], rowCount: 1 }; }
          if (sql.startsWith("UPDATE issuer_activation_codes")) { state.codes.get(params[0]).used_at = new Date(); return { rows: [], rowCount: 1 }; }
          if (sql.startsWith("SELECT license_id FROM issuer_refresh_tokens")) { const row = state.tokens.get(params[0]); return { rows: row ? [{ license_id: row.license_id }] : [] }; }
          if (sql.startsWith("SELECT * FROM issuer_licenses WHERE id=$1 FOR UPDATE")) { const row = state.licenses.get(params[0]); return { rows: row ? [{ ...row }] : [] }; }
          if (sql.startsWith("SELECT * FROM issuer_refresh_tokens WHERE token_hash=$1 AND")) { const row = state.tokens.get(params[0]); return { rows: row ? [{ ...row }] : [] }; }
          if (sql.startsWith("UPDATE issuer_refresh_tokens SET rotated_at")) { state.tokens.get(params[0]).rotated_at = new Date(); return { rows: [], rowCount: 1 }; }
          if (sql.startsWith("UPDATE issuer_licenses SET issued_at")) { const row = state.licenses.get(params[0]); row.issued_at = new Date(params[1] * 1000); row.expires_at = new Date(params[2] * 1000); return { rows: [], rowCount: 1 }; }
          if (sql.startsWith("UPDATE issuer_licenses SET status='expired'")) { const row = state.licenses.get(params[0]); if (row) row.status = "expired"; return { rows: [], rowCount: 1 }; }
          if (sql.startsWith("UPDATE issuer_refresh_tokens SET revoked_at")) { for (const row of state.tokens.values()) if (row.license_id === params[0]) row.revoked_at = new Date(); return { rows: [], rowCount: 1 }; }
          throw Error(`unexpected client SQL: ${sql}`);
        }, release() {},
      };
    },
  };
  return { pool, state };
}

test("config, database schema and RS256 license claims", async () => {
  assert.equal(cfg.path, "/v1/license");
  assert.equal(cfg.ttlSec, 3600);
  assert.match(schemaSql, /issuer_clients/);
  assert.match(schemaSql, /entitlement_expires_at/);
  const claims = licenseClaims({ licenseId: "4f0c9c41-8e8f-4e15-b52b-2c4e72f45f91", customerId: customer, usersLimit: 10, accountsLimit: 50, iat: 1700000000, exp: 1700003600 }, cfg);
  assert.deepEqual(claims.limits, { users: 10, accounts: 50 });
  assert.equal(signedClaims(signLicense(claims, pem, cfg)).jti, claims.jti);
  assert.equal(createPublicKey(derivePublicKey(pem)).asymmetricKeyType, "rsa");
  assert.equal(validateSigningPrivateKey(pem).asymmetricKeyDetails.modulusLength >= 2048, true);
  const weak = generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  assert.throws(() => validateSigningPrivateKey(weak), /issuer_signing_key_must_be_rsa_2048_or_higher/);
});

test("issuer provisions hashed per-instance keys and supports rotation/revocation", async () => {
  let row;
  const pool = { query: async (sql, params = []) => {
    if (sql === "SELECT 1") return { rows: [{ "?column?": 1 }], rowCount: 1 };
    if (sql.startsWith("INSERT INTO issuer_clients")) { row = { customer_id: params[1], instance_id: params[2], application_id: params[3], api_key_hash: params[4], status: "active" }; return { rowCount: 1 }; }
    if (sql.startsWith("UPDATE issuer_clients SET api_key_hash")) { if (!row || row.status !== "active") return { rowCount: 0 }; row.api_key_hash = params[3]; return { rowCount: 1 }; }
    if (sql.startsWith("UPDATE issuer_clients SET status='revoked'")) { if (!row || row.status !== "active") return { rowCount: 0 }; row.status = "revoked"; return { rowCount: 1 }; }
    throw Error(`unexpected SQL: ${sql}`);
  } };
  const first = await createClientCredential(pool, identityArg);
  assert.match(first.api_key, /^gwk_/); assert.notEqual(row.api_key_hash, first.api_key); assert.equal(row.api_key_hash.length, 64);
  const rotated = await rotateClientCredential(pool, identityArg);
  assert.notEqual(rotated.api_key, first.api_key);
  assert.equal(row.api_key_hash, (await import("node:crypto")).createHash("sha256").update(rotated.api_key).digest("hex"));
  assert.equal((await revokeClientCredential(pool, identityArg)).status, "revoked");
  await assert.rejects(rotateClientCredential(pool, identityArg), { code: "client_credential_not_found" });
});

test("activation is bound to client identity and refresh cannot exceed the fixed entitlement end", async () => {
  const { pool, state } = activationHarness();
  const now = Date.now();
  const created = await createActivationCode(pool, { ...identityArg, usersLimit: 12, accountsLimit: 30, ttlSec: 3600, licenseTermSec: 7200 });
  assert.equal(state.codes.has(created.code), false);
  assert.equal(state.codes.has(activationCodeHash(created.code)), true);
  assert.equal(new Date(created.entitlement_expires_at).getTime() > now, true);
  const issuer = new LicenseIssuer({ pool, config: cfg, privateKey: pem });
  const wrong = { ...identity, instance_id: otherInstance };
  await assert.rejects(issuer.activate(created.code, wrong), { code: "activation_code_binding_mismatch", status: 403 });
  assert.equal(state.codes.get(activationCodeHash(created.code)).used_at, undefined, "mismatched instance must not consume the activation code");
  const activated = await issuer.activate(created.code, identity);
  const initialClaims = signedClaims(activated.license);
  assert.equal(initialClaims.instance_id, instance); assert.equal(initialClaims.limits.accounts, 30);
  assert.equal(initialClaims.exp <= Math.floor(new Date(created.entitlement_expires_at).getTime() / 1000), true);
  await assert.rejects(issuer.activate(created.code, identity), { code: "activation_code_invalid" });
  const refreshed = await issuer.refresh(activated.refresh_token, identity);
  const refreshedClaims = signedClaims(refreshed.license);
  assert.equal(refreshedClaims.exp <= initialClaims.exp + 3600, true);
  assert.equal(refreshedClaims.exp <= Math.floor(new Date(created.entitlement_expires_at).getTime() / 1000), true);
  assert.ok(refreshed.refresh_token);
});

test("status is scoped to exact customer, instance and application", async () => {
  const id = "4f0c9c41-8e8f-4e15-b52b-2c4e72f45f91";
  let row = { id, status: "active", expires_at: new Date(Date.now() + 60000), customer_id: customer, instance_id: instance, application_id: "claude-gateway" };
  const pool = { query: async (sql, params = []) => {
    if (sql === "SELECT 1") return { rows: [{ "?column?": 1 }], rowCount: 1 };
    if (sql.startsWith("SELECT * FROM issuer_licenses")) return { rows: row && row.id === params[0] && row.customer_id === params[1] && row.instance_id === params[2] && row.application_id === params[3] ? [row] : [] };
    throw Error(`unexpected query: ${sql}`);
  } };
  const issuer = new LicenseIssuer({ pool, config: cfg, privateKey: pem });
  assert.equal((await issuer.status(id, identity)).status, "active");
  assert.equal((await issuer.status(id, { ...identity, instance_id: otherInstance })).status, "not_found");
  assert.equal((await issuer.status(id, { ...identity, customer_id: "other" })).status, "not_found");
});

test("HTTP requires the provisioned per-instance bearer and exposes verifier key/health only", async t => {
  const id = "4f0c9c41-8e8f-4e15-b52b-2c4e72f45f91";
  const expires = new Date(Date.now() + 60000);
  const key = "gwk_fixture-key";
  const hash = (await import("node:crypto")).createHash("sha256").update(key).digest("hex");
  const pool = { query: async (sql, params = []) => {
    if (sql === "SELECT 1") return { rows: [{ "?column?": 1 }], rowCount: 1 };
    if (sql.startsWith("SELECT customer_id,instance_id,application_id FROM issuer_clients")) return params[0] === hash ? { rows: [identity] } : { rows: [] };
    if (sql.startsWith("SELECT * FROM issuer_licenses")) return params[0] === id && params[1] === customer && params[2] === instance && params[3] === "claude-gateway" ? { rows: [{ id, status: "active", expires_at: expires, customer_id: customer, instance_id: instance, application_id: "claude-gateway" }] } : { rows: [] };
    throw Error(`unexpected query: ${sql}`);
  } };
  const issuer = new LicenseIssuer({ pool, config: cfg, privateKey: pem });
  const server = createIssuerHttpServer({ issuer, logger: { error() {} } });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/healthz`)).status, 200);
  const publicKeyResponse = await fetch(`${base}/public-key`); assert.equal(publicKeyResponse.status, 200); assert.equal(createPublicKey((await publicKeyResponse.json()).public_key).asymmetricKeyType, "rsa");
  const headers = { "content-type": "application/json" };
  const unauth = await fetch(`${base}/v1/license/status`, { method: "POST", headers, body: JSON.stringify({ jti: id }) }); assert.equal(unauth.status, 401);
  const valid = await fetch(`${base}/v1/license/status`, { method: "POST", headers: { ...headers, authorization: `Bearer ${key}` }, body: JSON.stringify({ jti: id }) });
  assert.deepEqual(await valid.json(), { active: true, status: "active", expires_at: expires.toISOString(), license_id: id });
});

test("license revocation atomically revokes remaining refresh tokens", async () => {
  let license = { id: "4f0c9c41-8e8f-4e15-b52b-2c4e72f45f91", status: "active" }; let refreshRevoked = false;
  const client = { query: async sql => {
    if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [] };
    if (sql.startsWith("UPDATE issuer_licenses SET status='revoked'")) { license = { ...license, status: "revoked" }; return { rowCount: 1, rows: [{ id: license.id }] }; }
    if (sql.startsWith("UPDATE issuer_refresh_tokens SET revoked_at")) { refreshRevoked = true; return { rows: [] }; }
    throw Error(`unexpected SQL: ${sql}`);
  }, release() {} };
  assert.deepEqual(await revokeIssuerLicense({ connect: async () => client }, license.id), { license_id: license.id, status: "revoked" });
  assert.equal(refreshRevoked, true); assert.equal(license.status, "revoked");
});

test("readiness is 503 when PostgreSQL is unavailable", async t => {
  const pool = { query: async sql => { if (sql === "SELECT 1") throw Error("database unavailable"); throw Error(`unexpected query: ${sql}`); } };
  const issuer = new LicenseIssuer({ pool, config: cfg, privateKey: pem });
  const server = createIssuerHttpServer({ issuer, logger: { error() {} } });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/healthz`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, service: "license-issuer", database: "unavailable" });
});
