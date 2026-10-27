import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";
import { importClaudeOAuthToken, rejectCredentialMutation, OAuthTokenImportError } from "../../backend/oauth-token-import.mjs";
import { openSecret } from "../../backend/integrations.mjs";
import { createBackendRouter } from "../../backend/router.mjs";
import http from "node:http";
import { once } from "node:events";
import { publicOAuthAccount } from "../../backend/schema.mjs";

const root = await mkdtemp(path.join(tmpdir(), "claude-oauth-token-import-"));
const dataFile = path.join(root, "state.json");
const env = {
  NODE_ENV: "test",
  OFFLINE_ADMIN_IDENTIFIER: "wt000",
  OFFLINE_ADMIN_PASSWORD: "00000000",
  OFFLINE_ADMIN_ROLE: "admin",
  OAUTH_TOKEN_ENCRYPTION_KEY: "test-token-encryption-key-32-bytes-minimum",
};
try {
  const backend = await createBackend({ dataFile, env });
  const login = await backend.login({ identifier: "wt000", password: "00000000", kind: "admin" });
  const admin = login.user;
  const result = await importClaudeOAuthToken({ store: backend.store, user: admin, env, input: {
    provider: "claude",
    name: "Primary Claude",
    access_token: "sk-ant-oat01-test-secret-token",
    expires_in: 3600,
    max_concurrency: 3,
  } });
  assert.equal(result.ok, true);
  assert.equal(result.account.provider, "anthropic");
  assert.equal(result.account.name, "Primary Claude");
  assert.equal(result.account.max_concurrency, 3);
  assert.equal(result.account.credential_present, true);
  assert.equal(result.account.access_token_enc, undefined);
  assert.equal(result.account.access_token, undefined);
  assert.match(result.account.access_token_fingerprint, /^[0-9a-f]{16}$/);
  const persisted = JSON.parse(await readFile(dataFile, "utf8"));
  const stored = persisted.oauthAccounts.find((item) => item.id === result.account.id);
  assert.ok(stored.access_token_enc?.startsWith("v1."));
  assert.equal(openSecret(stored.access_token_enc, { env }), "sk-ant-oat01-test-secret-token");
  assert.equal(JSON.stringify(result).includes("sk-ant-oat01-test-secret-token"), false);
  assert.equal(JSON.stringify(persisted).includes("sk-ant-oat01-test-secret-token"), false);

  await assert.rejects(
    () => importClaudeOAuthToken({ store: backend.store, user: admin, env, input: { access_token: "sk-ant-oat01-test-secret-token" } }),
    (error) => error instanceof OAuthTokenImportError && error.code === "account_already_exists" && error.status === 409 && error.detail?.overwrite_allowed === true,
  );
  const replaced = await importClaudeOAuthToken({ store: backend.store, user: admin, env, input: { access_token: "sk-ant-oat01-test-secret-token", replace_existing: true } });
  assert.equal(replaced.overwritten, true);
  assert.equal(replaced.account.id, result.account.id);
  await assert.rejects(
    () => importClaudeOAuthToken({ store: backend.store, user: admin, env, input: { provider: "openai", access_token: "sk-ant-oat01-test-secret-token" } }),
    (error) => error.code === "unsupported_provider",
  );
  await assert.rejects(
    () => importClaudeOAuthToken({ store: backend.store, user: admin, env, input: { access_token: "short" } }),
    (error) => error.code === "invalid_oauth_token",
  );
  assert.throws(() => rejectCredentialMutation({ access_token_enc: "v1.secret" }), (error) => error.code === "credential_field_not_allowed");
  assert.throws(() => rejectCredentialMutation({ nested: { token: "secret" } }), (error) => error.code === "credential_field_not_allowed");
  await assert.rejects(() => backend.createCollection("oauthAccounts", { id: "bypass", access_token_enc: "injected" }), (error) => error.code === "credential_field_not_allowed");
  await assert.rejects(() => backend.updateCollection("oauthAccounts", result.account.id, { token: "injected" }), (error) => error.code === "credential_field_not_allowed");
  const safeGenericList = await backend.listCollection("oauthAccounts");
  assert.equal(safeGenericList.items[0].access_token_enc, undefined);
  const legacyDto = publicOAuthAccount({ token_enc: "legacy-ciphertext", oauth_access_token_enc: "legacy-oauth", accessToken: "legacy-camel-token", nested: { refresh_token: "legacy-refresh" }, token_fingerprint: "abcdef", usage: { input_tokens: 10 } });
  assert.equal(JSON.stringify(legacyDto).includes("legacy-"), false);
  assert.equal(legacyDto.token_fingerprint, "abcdef");
  assert.equal(legacyDto.usage.input_tokens, 10);
  const empty = await backend.importOAuthToken(admin, { access_token: "  " }).catch((error) => error);
  assert.equal(empty.code, "oauth_token_required");
  const noEncryption = await importClaudeOAuthToken({ store: backend.store, user: admin, env: {}, input: { access_token: "test-no-encryption-token" } }).catch((error) => error);
  assert.equal(noEncryption.code, "token_encryption_not_configured");
  assert.equal((await backend.store.collection("oauthAccounts")).length, 1);

  // Service and framework-neutral route adapters share the same import seam.
  const router = createBackendRouter(backend);
  const routed = await router({ method: "POST", pathname: "/admin/oauth-accounts/import-token", user: admin, body: { token: "service-router-import-token" } });
  assert.equal(routed.status, 201);
  assert.equal(routed.body.credential_present, true);
  const denied = await router({ method: "POST", pathname: "/admin/oauth-accounts/import-token", user: { id: "vendor", role: "vendor" }, body: { token: "vendor-disallowed-token" } });
  assert.equal(denied.status, 403);
  // The target's /import-token alias is admin-only: a vendor-admin receives the
  // generic "Not available for vendor accounts" denial, never a 201.
  const vendorImport = await router({ method: "POST", pathname: "/admin/oauth-accounts/import-token", user: { id: "vendor-admin", role: "vendor", vendor_role: "admin" }, body: { token: "vendor-admin-import-token" } });
  assert.equal(vendorImport.status, 403);
  assert.equal(vendorImport.body.error, "Not available for vendor accounts");
  const direct = await backend.createOAuthAccount(admin, { token: "service-direct-import-token", name: "Direct" });
  assert.equal(direct.import_source, "operator_oauth_token");
  const duplicates = await Promise.all(Array.from({ length: 5 }, () => backend.importOAuthToken(admin, { token: "concurrent-import-token" }).then(() => "imported", (error) => error.code)));
  assert.equal(duplicates.filter((item) => item === "imported").length, 1);
  assert.equal(duplicates.filter((item) => item === "account_already_exists").length, 4);

  // A configured identity probe records observation, not raw upstream bodies.
  const probe = http.createServer((req, res) => {
    assert.equal(req.headers.authorization, "Bearer identity-probe-import-token");
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "claude-user-1", email: "claude@example.test", access_token: "do-not-echo", subscription: { type: "max", refresh_token: "subscription-secret" } }));
  });
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  try {
    const identity = await importClaudeOAuthToken({ store: backend.store, user: admin, env: { ...env, OAUTH_USERINFO_URL: `http://127.0.0.1:${probe.address().port}` }, input: { token: "identity-probe-import-token" } });
    assert.equal(identity.probe.ok, true);
    assert.equal(identity.account.name, "claude");
    assert.equal(identity.account.email, "claude@example.test");
    assert.equal(identity.account.account_uuid, "claude-user-1");
    assert.equal(JSON.stringify(identity).includes("do-not-echo"), false);
    assert.equal(JSON.stringify(identity).includes("subscription-secret"), false);
  } finally { probe.close(); await once(probe, "close"); }

  console.log("oauth token import: PASS");
} finally {
  await rm(root, { recursive: true, force: true });
}
