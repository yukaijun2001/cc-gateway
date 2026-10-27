import assert from "node:assert/strict";
import test from "node:test";
import { ClaudeGateway } from "../../backend/claude-gateway.mjs";
import { sealSecret } from "../../backend/integrations.mjs";
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "token-expiry-regression-fixture-key";

test("expiry at Unix epoch is expired and missing access token is refreshed only once", async () => {
  const gateway = new ClaudeGateway({ store: {} });
  let calls = 0;
  gateway.refreshAccount = async () => { calls++; return { ok: false }; };
  const expired = { token_expires_at: "1970-01-01T00:00:00.000Z", access_token_enc: sealSecret("stale-access"), refresh_token_enc: sealSecret("fixture-refresh") };
  assert.equal(await gateway.tokenFor(expired), null);
  assert.equal(calls, 1);
  calls = 0;
  assert.equal(await gateway.tokenFor({ ...expired, access_token_enc: null, token_expires_at: "2020-01-01T00:00:00Z" }), null);
  assert.equal(calls, 1, "failed refresh must not run twice for the same request");
  calls = 0;
  assert.equal(await gateway.tokenFor({ access_token_enc: sealSecret("valid-no-expiry") }), "valid-no-expiry");
  assert.equal(calls, 0);
  gateway.refreshAccount = async row => { calls++; row.access_token_enc = sealSecret("rotated-access"); row.token_expires_at = new Date(Date.now() + 3600_000).toISOString(); return { ok: true }; };
  assert.equal(await gateway.tokenFor({ ...expired }), "rotated-access");
  assert.equal(calls, 1);
});
