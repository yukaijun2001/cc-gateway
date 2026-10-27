import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { JsonStore } from "../../backend/store.mjs";
import { emptyState } from "../../backend/schema.mjs";
import { openSecret, sealSecret } from "../../backend/integrations.mjs";
import { reauthorizeClaudeAccount } from "../../backend/claude-onboarding.mjs";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";

const encryptionKey = "oauth-reauthorize-test-encryption-key";
const accountUuid = "acct-fixed-111";
const organizationUuid = "org-fixed-222";

const profileRequests = [];
const upstream = http.createServer(async (req, res) => {
  const authorization = String(req.headers.authorization || "");
  const requestUrl = new URL(req.url, "http://127.0.0.1");
  profileRequests.push({ method: req.method, url: req.url, authorization });
  if (requestUrl.pathname !== "/profile") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
    return;
  }
  if (authorization === "Bearer sk-ant-oat01-mismatch-token") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      email: "other@example.test",
      account_uuid: "acct-other-999",
      organization_uuid: organizationUuid,
    }));
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({
    email: "Reauthorized.User@example.test",
    account_uuid: accountUuid,
    organization_uuid: organizationUuid,
    subscription: { type: "max" },
  }));
});
upstream.listen(0, "127.0.0.1");
await once(upstream, "listening");

const savedEnv = {
  OAUTH_TOKEN_ENCRYPTION_KEY: process.env.OAUTH_TOKEN_ENCRYPTION_KEY,
  OAUTH_USERINFO_URL: process.env.OAUTH_USERINFO_URL,
  OAUTH_USERINFO_ENDPOINT: process.env.OAUTH_USERINFO_ENDPOINT,
  CLAUDE_SI_CONVERSION_URL: process.env.CLAUDE_SI_CONVERSION_URL,
};
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = encryptionKey;
process.env.OAUTH_USERINFO_URL = `http://127.0.0.1:${upstream.address().port}/profile`;
delete process.env.OAUTH_USERINFO_ENDPOINT;
delete process.env.CLAUDE_SI_CONVERSION_URL;

const root = await mkdtemp(path.join(tmpdir(), "claude-oauth-reauthorize-"));
const store = new JsonStore(path.join(root, "state.json"), { seed: emptyState() });
await store.init();
await store.insert("outboundProxies", {
  id: "proxy-primary",
  name: "Local identity proxy",
  status: "active",
  url: `http://127.0.0.1:${upstream.address().port}`,
  created_at: new Date().toISOString(),
});

const now = new Date().toISOString();
const preserved = {
  owner_user_id: "owner-vendor-1",
  group_ids: ["group-primary", "group-cc"],
  outbound_proxy_id: "proxy-primary",
  policy_template_id: "policy-primary",
  cc_template_id: "cc-template-primary",
  inference_backend: "native",
  status: "active",
  cooldown_until: "2030-01-01T00:00:00.000Z",
  usage_history: [
    { date: "2026-10-22", requests: 12, input_tokens: 900, output_tokens: 140 },
    { date: "2026-10-23", requests: 9, input_tokens: 700, output_tokens: 120 },
  ],
  created_at: "2026-10-01T00:00:00.000Z",
};

function account(id, name) {
  return {
    id,
    name,
    label: name,
    email: `${id}@example.test`,
    provider: "anthropic",
    auth_kind: "oauth",
    credential_kind: "oauth",
    oauth_flow: "login",
    credential_present: true,
    account_uuid: accountUuid,
    organization_uuid: organizationUuid,
    access_token_enc: sealSecret(`sk-ant-oat01-old-${id}`),
    refresh_token_enc: sealSecret(`sk-ant-ort01-old-${id}`),
    access_token_fingerprint: `old-access-${id}`,
    refresh_token_fingerprint: `old-refresh-${id}`,
    token_revision: 3,
    error: "old error",
    error_code: "old_error",
    error_message: "old error",
    probe_error: "old probe error",
    created_at: preserved.created_at,
    updated_at: now,
    ...structuredClone(preserved),
  };
}

const primary = account("oauth-primary", "Primary account");
const siAccount = account("oauth-si", "SI account");
const mismatch = account("oauth-mismatch", "Mismatch account");
const expired = account("oauth-expired", "Expired account");
const unconfigured = account("oauth-sk-unconfigured", "SK account");
const routed = account("oauth-routed", "Routed account");
for (const row of [primary, siAccount, mismatch, expired, unconfigured, routed]) await store.insert("oauthAccounts", row);

const admin = { id: "admin-1", role: "admin" };

async function rejectsWith(promise, status, code, label) {
  await assert.rejects(promise, (error) => {
    assert.equal(error?.status, status, `${label}: status`);
    assert.equal(error?.code, code, `${label}: code`);
    return true;
  });
}

function assertPreserved(before, after) {
  for (const key of Object.keys(preserved)) {
    assert.deepEqual(after[key], before[key], `${key} must remain unchanged`);
  }
  assert.equal(after.created_at, before.created_at);
  assert.equal(after.id, before.id);
  assert.equal(after.name, before.name);
}

function siToken(claims) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `sk-ant-si-${header}.${payload}.test-signature`;
}

try {
  {
    const before = await store.get("oauthAccounts", primary.id);
    const result = await reauthorizeClaudeAccount({
      store,
      user: admin,
      account: before,
      mode: "import",
      input: {
        mode: "access_token",
        access_token: "sk-ant-oat01-primary-replacement-token",
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.status, "updated");
    assert.equal(result.credential_changed, true);
    assert.equal(result.usage_fetched, false);
    assert.equal(result.account.id, primary.id);
    const after = await store.get("oauthAccounts", primary.id);
    assertPreserved(before, after);
    assert.equal(after.credential_kind, "long_lived_access");
    assert.equal(after.token_revision, 4);
    assert.equal(after.error, null);
    assert.equal(after.error_code, null);
    assert.equal(after.error_message, null);
    assert.equal(after.probe_error, null);
    assert.equal(openSecret(after.access_token_enc), "sk-ant-oat01-primary-replacement-token");
    assert.equal(openSecret(after.refresh_token_enc), "sk-ant-ort01-old-oauth-primary");
    assert.equal(JSON.stringify(result).includes("sk-ant-oat01-primary-replacement-token"), false);
    assert.equal(JSON.stringify(result).includes(after.access_token_enc), false);
    console.log("PASS manual OAT import replaces credentials and preserves account state");
  }

  {
    const before = await store.get("oauthAccounts", siAccount.id);
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    const token = siToken({
      sub: accountUuid,
      account_uuid: accountUuid,
      organization_uuid: organizationUuid,
      workspace_uuid: "workspace-1",
      session_id: "session-1",
      environment_kind: "production",
      role: "user",
      iat: Math.floor(Date.now() / 1000) - 60,
      exp: expiresAt,
    });
    const result = await reauthorizeClaudeAccount({
      store,
      user: admin,
      account: before,
      mode: "si",
      input: { access_token: token },
    });
    assert.equal(result.ok, true);
    assert.equal(result.account.id, siAccount.id);
    const after = await store.get("oauthAccounts", siAccount.id);
    assertPreserved(before, after);
    assert.equal(after.credential_kind, "session_access");
    assert.equal(after.si_credential, true);
    assert.equal(after.si_token_info.account_uuid, accountUuid);
    assert.equal(after.si_token_info.organization_uuid, organizationUuid);
    assert.equal(after.si_token_info.workspace_uuid, "workspace-1");
    assert.equal(after.si_token_info.session_id, "session-1");
    assert.equal(after.si_token_info.role, "user");
    assert.equal(after.si_token_info.expires_at, new Date(expiresAt * 1000).toISOString());
    assert.equal(after.token_expires_at, new Date(expiresAt * 1000).toISOString());
    assert.equal(openSecret(after.access_token_enc), token);
    console.log("PASS SI token claims are validated and persisted");
  }

  {
    const before = await store.get("oauthAccounts", mismatch.id);
    await rejectsWith(
      reauthorizeClaudeAccount({
        store,
        user: admin,
        account: before,
        mode: "import",
        input: { mode: "access_token", access_token: "sk-ant-oat01-mismatch-token" },
      }),
      409,
      "account_identity_mismatch",
      "identity mismatch",
    );
    assert.equal((await store.get("oauthAccounts", mismatch.id)).access_token_fingerprint, before.access_token_fingerprint);
    console.log("PASS a credential for another account UUID is rejected without mutation");
  }

  {
    const before = await store.get("oauthAccounts", expired.id);
    const token = siToken({
      account_uuid: accountUuid,
      organization_uuid: organizationUuid,
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    await rejectsWith(
      reauthorizeClaudeAccount({
        store,
        user: admin,
        account: before,
        mode: "si",
        input: { access_token: token },
      }),
      400,
      "invalid_token_expiry",
      "expired SI",
    );
    assert.equal((await store.get("oauthAccounts", expired.id)).access_token_fingerprint, before.access_token_fingerprint);
    console.log("PASS an expired SI token is rejected without mutation");
  }

  {
    const before = await store.get("oauthAccounts", unconfigured.id);
    await rejectsWith(
      reauthorizeClaudeAccount({
        store,
        user: admin,
        account: before,
        mode: "session_key_si",
        input: { session_key: "sk-ant-sid01-reauthorize-fixture" },
      }),
      503,
      "si_conversion_not_configured",
      "unconfigured SK conversion",
    );
    assert.equal((await store.get("oauthAccounts", unconfigured.id)).access_token_fingerprint, before.access_token_fingerprint);
    console.log("PASS SK to SI conversion reports a missing adapter without mutation");
  }

  {
    let status = null;
    let body = null;
    const result = await handleExtendedAdminApi({
      req: { method: "POST" },
      res: {},
      url: new URL(`http://127.0.0.1/api/admin/oauth-accounts/${routed.id}/reauthorize/import`),
      store,
      u: admin,
      json: (_res, nextStatus, nextBody) => {
        status = nextStatus;
        body = nextBody;
        return nextBody;
      },
      error: (_res, nextStatus, code, message) => {
        status = nextStatus;
        body = { error: code, message };
        return body;
      },
      readJson: async () => ({
        mode: "access_token",
        access_token: "sk-ant-oat01-routed-replacement-token",
      }),
      text: null,
    });
    assert.notEqual(result, false);
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.account.id, routed.id);
    const after = await store.get("oauthAccounts", routed.id);
    assert.equal(after.id, routed.id);
    assert.equal(after.owner_user_id, routed.owner_user_id);
    assert.deepEqual(after.group_ids, routed.group_ids);
    assert.equal(after.cc_template_id, routed.cc_template_id);
    assert.equal(openSecret(after.access_token_enc), "sk-ant-oat01-routed-replacement-token");
    console.log("PASS POST /admin/oauth-accounts/:id/reauthorize/import dispatches to credential replacement");
  }

  assert.ok(profileRequests.length >= 4);
  console.log("oauth reauthorize: PASS");
} finally {
  upstream.close();
  await once(upstream, "close");
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  await rm(root, { recursive: true, force: true });
}
