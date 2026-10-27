import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readLicenseConfiguration, publicLicenseConfiguration, saveLicenseConfiguration, LICENSE_CONFIGURATION_KEY, normalizeLicenseServerUrl } from "../../backend/license-config.mjs";
import { openSecret } from "../../backend/integrations.mjs";
import { publicLicenseSetting } from "../../backend/license-service.mjs";

const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const publicKey = keys.publicKey.export({ type: "spki", format: "pem" }).toString();
function fixture() {
  const state = { settings: [] };
  return { state, store: { async collection() { return structuredClone(state.settings); }, async transact(fn) { return fn(state); } } };
}
const env = { OAUTH_TOKEN_ENCRYPTION_KEY: "fixture-encryption-key", SECRET_FILES_DIR: "/unconfigured-license-test", LICENSE_PUBLIC_KEY_FILE: "/unconfigured-license-test/public.pem", LICENSE_API_KEY_FILE: "/unconfigured-license-test/api-key" };

test("license configuration validates, encrypts, preserves/clears secrets and overrides env as a whole", async () => {
  assert.equal(normalizeLicenseServerUrl("http://203.0.113.10:8787/v1/license"), "http://203.0.113.10:8787/v1/license");
  const { state, store } = fixture();
  const initial = publicLicenseConfiguration(await readLicenseConfiguration(store, { env }));
  assert.equal(initial.source, "environment"); assert.equal(initial.clock_skew_sec, 60);
  let result = await saveLicenseConfiguration(store, { public_key: publicKey, server_url: "http://203.0.113.10:8787/v1/license", api_key: "fixture-key", issuer: "iss", audience: "aud", timeout_ms: 500, clock_skew_sec: 0 }, { env });
  assert.equal(result.source, "database"); assert.equal(result.api_key, ""); assert.equal(result.verifier_configured, true);
  assert.equal(result.server_url, "http://203.0.113.10:8787/v1/license");
  assert.equal(result.enforcement, "status_only");
  const stored = state.settings[0];
  assert.equal(openSecret(stored.value.api_key_enc, { env }), "fixture-key");
  assert.equal(JSON.stringify(stored).includes("fixture-key"), false);
  assert.equal(JSON.stringify(publicLicenseSetting(stored)).includes(stored.value.api_key_enc), false);
  result = await saveLicenseConfiguration(store, { api_key: "", timeout_ms: 900 }, { env });
  assert.equal(result.api_key_configured, true);
  await assert.rejects(saveLicenseConfiguration(store, { server_url: "https://other.test/license" }, { env }), { code: "license_api_key_reentry_required", status: 409 });
  const before = JSON.stringify(state);
  for (const invalid of [[], { unknown: true }, { public_key: keys.privateKey.export({ type: "pkcs8", format: "pem" }).toString() }, { timeout_ms: 99 }, { clock_skew_sec: 301 }, { clear_api_key: "yes" }, { server_url: "https://u:p@issuer.test" }, { api_key: "a\nb" }]) {
    await assert.rejects(saveLicenseConfiguration(store, invalid, { env }));
    assert.equal(JSON.stringify(state), before);
  }
  result = await saveLicenseConfiguration(store, { public_key: "", server_url: "", clear_api_key: true }, { env });
  assert.equal(result.api_key_configured, false); assert.equal(result.verifier_configured, false);
  const changedEnv = { ...env, LICENSE_PUBLIC_KEY: publicKey, LICENSE_SERVER_URL: "https://env.test", LICENSE_API_KEY: "must-not-return" };
  const reread = await readLicenseConfiguration(store, { env: changedEnv });
  assert.equal(reread.public_key, ""); assert.equal(reread.server_url, ""); assert.equal(reread.api_key, "");
});

test("missing/wrong deployment encryption key cannot silently replace existing license credentials", async () => {
  const { store, state } = fixture();
  await saveLicenseConfiguration(store, { public_key: publicKey, api_key: "fixture-key" }, { env });
  const before = JSON.stringify(state);
  const wrong = { ...env, OAUTH_TOKEN_ENCRYPTION_KEY: "other-key" };
  assert.equal((await readLicenseConfiguration(store, { env: wrong })).credentials_readable, false);
  await assert.rejects(saveLicenseConfiguration(store, { issuer: "other" }, { env: wrong }), { code: "license_credentials_unreadable" });
  assert.equal(JSON.stringify(state), before);
  assert.equal((await readLicenseConfiguration(store, { env })).credentials_readable, true);
  await saveLicenseConfiguration(store, { clear_api_key: true }, { env: wrong });
  assert.equal(state.settings[0].key, LICENSE_CONFIGURATION_KEY);
  assert.equal((await readLicenseConfiguration(store, { env: wrong })).api_key_configured, false);
});

test("license configuration CAS rejects a concurrent update without overwriting it", async () => {
  const { store, state } = fixture();
  await saveLicenseConfiguration(store, { issuer: "original" }, { env });
  const transact = store.transact;
  store.transact = async fn => { state.settings[0].value.issuer = "concurrent"; return transact(fn); };
  await assert.rejects(saveLicenseConfiguration(store, { audience: "stale-write" }, { env }), { code: "license_configuration_changed", status: 409 });
  assert.equal(state.settings[0].value.issuer, "concurrent");
  assert.equal(state.settings[0].value.audience, "");
});

test("production deployments use environment trust roots and reject console trust-root writes", async () => {
  const { store, state } = fixture();
  const production = { ...env, NODE_ENV: "production", LICENSE_PUBLIC_KEY: publicKey, LICENSE_ISSUER: "issuer-env", LICENSE_AUDIENCE: "aud-env", LICENSE_SERVER_URL: "https://issuer.example/v1/license", LICENSE_API_KEY: "env-api-key" };
  // A database row must not shadow the deployment-provided verifier in production.
  state.settings.push({ id: "untrusted", key: LICENSE_CONFIGURATION_KEY, value: { public_key: "-----BEGIN PUBLIC KEY-----\nattacker\n-----END PUBLIC KEY-----", issuer: "attacker", audience: "attacker", server_url: "https://attacker.invalid", api_key_enc: null } });
  const read = await readLicenseConfiguration(store, { env: production });
  assert.equal(read.source, "environment");
  assert.equal(read.locked, true);
  assert.equal(read.issuer, "issuer-env");
  await assert.rejects(saveLicenseConfiguration(store, { issuer: "attacker" }, { env: production }), { code: "license_config_locked", status: 403 });
  assert.equal(state.settings.length, 1);
});
