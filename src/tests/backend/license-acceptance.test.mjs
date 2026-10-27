import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { JsonStore } from "../../backend/store.mjs";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";
import { openSecret } from "../../backend/integrations.mjs";

const directory = await mkdtemp(path.join(tmpdir(), "license-acceptance-"));
const file = path.join(directory, "state.json"), savedEnv = { ...process.env };
for (const key of Object.keys(process.env)) if (/^(LICENSE_|KAFKA_|OAUTH_TOKEN_ENCRYPTION_KEY|SECRET_FILES)/.test(key)) delete process.env[key];
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const now = Math.floor(Date.now() / 1000);
Object.assign(process.env, {
  LICENSE_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }),
  LICENSE_ISSUER: "local-acceptance", LICENSE_AUDIENCE: "local-test-app", LICENSE_CLOCK_SKEW_SEC: "0",
  OAUTH_TOKEN_ENCRYPTION_KEY: "isolated-license-test-encryption-key", SECRET_FILES_DIR: directory,
});
const baseClaims = { iss: "local-acceptance", aud: "local-test-app", sub: "test-customer", instance_id: "temporary-instance", application_id: "claude-gateway", iat: now - 10, exp: now + 600, limits: { users: 1, accounts: 0 }, ver: 2 };
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function compact(claims = baseClaims) {
  const input = `${encode({ alg: "RS256", kid: "temporary-key" })}.${encode(claims)}`;
  return `${input}.${sign("sha256", Buffer.from(input), keys.privateKey).toString("base64url")}`;
}
let store = new JsonStore(file);
await store.init();
await store.transact((state) => {
  state.users.push({ id: "test-user-a" }, { id: "test-user-b" }); state.oauthAccounts.push({ id: "test-account" });
  state.settings.push({ id: "malformed-license-instance", key: "license_instance_identity", value: "11111111-1111-1111-1111-111111111111" });
});
async function call(method, pathname, body) {
  let output;
  await handleMonitoringApi({ req: { method }, res: {}, u: { id: "temporary-admin", role: "admin" }, url: new URL(pathname, "http://test.local"), store,
    json: (_r, status, value) => { output = { status, body: value }; },
    error: (_r, status, error, message) => { output = { status, body: { error, message } }; }, readJson: async () => body,
  });
  assert.ok(output, "route must be handled");
  return output;
}
const config = async () => (await store.collection("settings")).find((row) => row.key === "monitoring_license")?.value;
const assertPrivate = (value, secrets = []) => {
  const serialized = JSON.stringify(value);
  for (const secret of secrets) assert.equal(serialized.includes(secret), false, "response must not expose supplied secret");
  assert.doesNotMatch(serialized, /"refresh_token(?:_enc)?"\s*:/);
  assert.doesNotMatch(serialized, /"signed_license"\s*:/);
};
let responseMode = "activation", server;
const requests = [];
try {
  let result = await call("GET", "/admin/license/status");
  assert.equal(result.body.ok, false); assert.equal(result.body.status, "not_configured"); assert.equal(result.body.lease.status, "not_configured");
  assert.equal(result.body.lease.instance_id, null); assert.equal(result.body.lease.customer_id, null); assert.equal(result.body.lease.issued_at, null);
  assert.match(result.body.instanceId, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notEqual(result.body.instanceId, "11111111-1111-1111-1111-111111111111", "malformed persisted UUID variant must be repaired before issuer provisioning");
  baseClaims.instance_id = result.body.instanceId;
  assert.deepEqual(result.body.counts, { users: 2, accounts: 1 }); assert.equal(result.body.signature, null); assert.equal(result.body.signature_present, false);

  const firstLicense = compact({ ...baseClaims, ok: false, status: "expired", counts: { users: 999 }, refresh_token: "claims-not-a-renewal-token" });
  result = await call("POST", "/admin/license/offline", { license_code: firstLicense });
  assert.equal(result.body.ok, true); assert.equal(result.body.status, "active");
  assert.deepEqual(result.body.gatewayReload, { ok: true, required: false, applied: false });
  assert.equal(result.body.enforcement, "status_only"); assert.equal(result.body.signature, null); assert.equal(result.body.signature_present, true);
  assert.equal(result.body.lease.expires_at, new Date(baseClaims.exp * 1000).toISOString());
  assert.equal(result.body.lease.issued_at, new Date(baseClaims.iat * 1000).toISOString()); assert.equal(result.body.licenseVersion, "2");
  assert.deepEqual(result.body.counts, { users: 2, accounts: 1 }); assert.deepEqual(result.body.overage, { users: true, accounts: true });
  assertPrivate(result.body, [firstLicense, "claims-not-a-renewal-token"]);
  store = new JsonStore(file); await store.init();
  assert.equal((await call("GET", "/admin/license/status")).body.status, "active");
  await store.transact((state) => state.users.push({ id: "test-user-c" }));
  assert.equal((await call("GET", "/admin/license/status")).body.counts.users, 3);

  const beforeFailure = await config();
  result = await call("POST", "/admin/license/offline", { license_code: `${firstLicense.slice(0, -12)}AAAAAAAAAAAA` });
  assert.equal(result.body.ok, false); assert.equal(result.body.status, "invalid"); assert.deepEqual(await config(), beforeFailure);
  result = await call("POST", "/admin/license/offline", { license_code: compact({ ...baseClaims, exp: now - 100 }) });
  assert.equal(result.body.ok, false); assert.equal(result.body.status, "expired"); assert.deepEqual(await config(), beforeFailure);
  assert.equal((await call("GET", "/admin/license/status")).body.status, "active");

  // Only this private fixture is seeded with expired/invalid stored material.
  const setFixtureLicense = async (value) => store.transact((state) => { state.settings.find((row) => row.key === "monitoring_license").value = value; });
  await setFixtureLicense({ mode: "online", licenseServerUrl: "http://127.0.0.1/fixture-only", signature: compact({ ...baseClaims, exp: now - 100 }), ok: true, status: "active" });
  result = await call("GET", "/admin/license/status"); assert.equal(result.body.ok, false); assert.equal(result.body.status, "expired"); assert.equal(result.body.lease.status, "expired"); assert.equal(result.body.lease.expires_at, new Date((now - 100) * 1000).toISOString());
  await setFixtureLicense({ mode: "offline", signature: "not.a.signature", ok: true, status: "active" });
  result = await call("GET", "/admin/license/status"); assert.equal(result.body.ok, false); assert.equal(result.body.status, "invalid"); assert.equal(result.body.lease.instance_id, null);
  assert.deepEqual(result.body.limits, { users: null, accounts: null }); assert.deepEqual(result.body.overage, { users: false, accounts: false });
  assert.equal(result.body.lease.expires_at, null); assert.equal(result.body.lease.issued_at, null); assert.equal(result.body.licenseVersion, null);
  await setFixtureLicense({ mode: "online", signature: "not.a.signature", licenseServerUrl: "https://legacy-user:legacy-password@example.test/license?api_key=private-query#private-fragment", max_users: 999, limits: { users: 999, accounts: 999 }, lease: { customer_id: "unverified-old-customer", expires_at: "2099-01-01" } });
  result = await call("GET", "/admin/license/status"); assert.equal(result.body.licenseServerUrl, "https://example.test/license");
  assertPrivate(result.body, ["legacy-user", "legacy-password", "private-query", "private-fragment", "unverified-old-customer"]);
  assert.equal(result.body.lease.customer_id, null); assert.equal(result.body.lease.expires_at, null); assert.deepEqual(result.body.limits, { users: null, accounts: null });

  server = http.createServer(async (req, res) => {
    let text = ""; for await (const chunk of req) text += chunk;
    requests.push(JSON.parse(text)); res.setHeader("content-type", "application/json");
    if (responseMode === "failure") { res.writeHead(503); return res.end(JSON.stringify({ error: "DO_NOT_RETURN_ISSUER_SECRET" })); }
    res.end(JSON.stringify({ signed_license: compact({ ...baseClaims, sub: `customer-${responseMode}` }), ...(responseMode === "no-token" ? {} : { refresh_token: responseMode === "activation" ? "temporary-refresh-one" : "temporary-refresh-two" }) }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  process.env.LICENSE_SERVER_URL = `http://127.0.0.1:${server.address().port}/license`;
  await setFixtureLicense({ mode: "offline", signature: compact() });
  result = await call("POST", "/admin/license/online", { authorization_code: "temporary-activation-code" });
  assert.equal(result.body.ok, true); assert.equal(result.body.status, "active"); assert.equal(result.body.mode, "online");
  assert.deepEqual(requests[0], { authorization_code: "temporary-activation-code" });
  assert.equal(result.body.capabilities.can_refresh, true); assertPrivate(result.body, ["temporary-refresh-one", "temporary-activation-code"]);
  const activated = await config(); assert.match(activated.refresh_token_enc, /^v1\./); assert.equal(openSecret(activated.refresh_token_enc), "temporary-refresh-one"); assert.equal(Object.hasOwn(activated, "refresh_token"), false);
  assert.equal((await readFile(file, "utf8")).includes("temporary-refresh-one"), false);

  store = new JsonStore(file); await store.init(); responseMode = "rotated";
  result = await call("POST", "/admin/license/refresh");
  assert.equal(result.body.ok, true); assert.equal(result.body.status, "active"); assert.deepEqual(requests[1], { refresh_token: "temporary-refresh-one" });
  assert.equal(openSecret((await config()).refresh_token_enc), "temporary-refresh-two"); assertPrivate(result.body, ["temporary-refresh-two"]);
  responseMode = "no-token";
  result = await call("POST", "/admin/license/refresh"); assert.equal(result.body.ok, true); assert.deepEqual(requests[2], { refresh_token: "temporary-refresh-two" }); assert.equal(openSecret((await config()).refresh_token_enc), "temporary-refresh-two");

  responseMode = "failure"; const good = await config();
  result = await call("POST", "/admin/license/refresh"); assert.equal(result.body.ok, false); assert.equal(result.body.status, "upstream_error");
  assertPrivate(result.body, ["DO_NOT_RETURN_ISSUER_SECRET", "temporary-refresh-two"]);
  const failed = await config(); assert.equal(failed.signature, good.signature); assert.equal(failed.refresh_token_enc, good.refresh_token_enc); assert.ok(failed.lastRefreshError?.code);
  result = await call("GET", "/admin/license/status"); assert.equal(result.body.ok, true); assert.equal(result.body.status, "active"); assert.ok(result.body.lastRefreshError); assertPrivate(result.body, ["temporary-refresh-two"]);
  const settings = await call("GET", "/admin/settings"); assertPrivate(settings.body, [good.signature, "temporary-refresh-two", good.refresh_token_enc]);
  const setting = await call("GET", "/admin/settings/monitoring_license"); assertPrivate(setting.body, [good.signature, good.refresh_token_enc]);
  result = await call("PUT", "/admin/settings/monitoring_license", { value: { signature: compact() } }); assert.ok(result.status >= 400); assert.equal((await config()).signature, good.signature);

  result = await call("POST", "/admin/license/offline", { license_code: compact({ iss: baseClaims.iss, aud: baseClaims.aud, application_id: baseClaims.application_id, instance_id: baseClaims.instance_id, iat: now - 1, exp: now + 100 }) });
  assert.equal(result.body.ok, true); assert.equal(result.body.lease.customer_id, null); assert.equal(result.body.lease.instance_id, baseClaims.instance_id); assert.equal(result.body.licenseVersion, null); assert.equal(result.body.capabilities.refresh_configured, false); assert.equal(Object.hasOwn(await config(), "refresh_token_enc"), false);
  console.log("license acceptance: PASS (isolated persisted routes, truthful status/counts, claim isolation, real local issuer, encrypted rotation/restart, failure preservation, settings protection)");
} finally {
  if (server) { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); }
  await rm(directory, { recursive: true, force: true });
  for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key];
  Object.assign(process.env, savedEnv);
}
