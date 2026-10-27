import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { JsonStore } from "../../backend/store.mjs";
import { emptyState } from "../../backend/schema.mjs";
import { sealSecret, openSecret } from "../../backend/integrations.mjs";
import { readClaudeObservation } from "../../backend/claude-onboarding.mjs";
import { startUsageRefreshScheduler } from "../../backend/usage-refresh-scheduler.mjs";

const savedEnv = {
  OAUTH_TOKEN_ENCRYPTION_KEY: process.env.OAUTH_TOKEN_ENCRYPTION_KEY,
  OAUTH_TOKEN_ENDPOINT: process.env.OAUTH_TOKEN_ENDPOINT,
  OAUTH_LOGIN_TOKEN_ENDPOINT: process.env.OAUTH_LOGIN_TOKEN_ENDPOINT,
  OAUTH_LOGIN_TOKEN_URL: process.env.OAUTH_LOGIN_TOKEN_URL,
  OAUTH_TOKEN_URL: process.env.OAUTH_TOKEN_URL,
  OAUTH_USERINFO_URL: process.env.OAUTH_USERINFO_URL,
  CLAUDE_USAGE_URL: process.env.CLAUDE_USAGE_URL,
};
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "usage-refresh-test-encryption-key";

let refreshCount = 0;
let usageCount = 0;
let usageMode = "success";
let unauthorizedRemaining = 0;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/token" && req.method === "POST") {
    refreshCount += 1;
    for await (const _chunk of req) {}
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      access_token: `access-${refreshCount}`,
      refresh_token: `refresh-${refreshCount}`,
      expires_in: 3600,
    }));
    return;
  }
  if (url.pathname === "/usage") {
    usageCount += 1;
    if (unauthorizedRemaining > 0) {
      unauthorizedRemaining -= 1;
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "token_expired" }));
      return;
    }
    if (usageMode === "failure") {
      res.writeHead(503, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "upstream_unavailable" }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      five_hour: { utilization: 25, resets_at: "2026-10-25T12:00:00.000Z" },
      seven_day: { utilization: 4, resets_at: "2026-10-31T00:00:00.000Z" },
    }));
    return;
  }
  res.writeHead(404);
  res.end();
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
process.env.OAUTH_TOKEN_ENDPOINT = `${base}/token`;
delete process.env.OAUTH_LOGIN_TOKEN_ENDPOINT;
delete process.env.OAUTH_LOGIN_TOKEN_URL;
delete process.env.OAUTH_TOKEN_URL;
process.env.CLAUDE_USAGE_URL = `${base}/usage`;

const root = await mkdtemp(path.join(tmpdir(), "claude-usage-refresh-"));
const store = await new JsonStore(path.join(root, "state.json"), { seed: emptyState() }).init();

function account(id, { expiresAt = new Date(Date.now() + 60 * 60_000).toISOString(), lastError = null } = {}) {
  return {
    id,
    name: id,
    email: `${id}@example.test`,
    provider: "anthropic",
    auth_kind: "oauth",
    credential_kind: "oauth",
    oauth_flow: "login",
    status: "active",
    access_token_enc: sealSecret(`old-access-${id}`),
    refresh_token_enc: sealSecret(`old-refresh-${id}`),
    token_expires_at: expiresAt,
    claude_utilization: { five_hour: { utilization: 0 }, seven_day: { utilization: 0 } },
    usage_updated_at: "2026-10-24T00:00:00.000Z",
    last_usage_error: lastError,
  };
}

try {
  const expired = account("expired", { expiresAt: "2020-01-01T00:00:00.000Z", lastError: "old usage error" });
  await store.insert("oauthAccounts", expired);
  const refreshed = await readClaudeObservation({ store, account: expired, kind: "usage" });
  let saved = await store.get("oauthAccounts", expired.id);
  assert.equal(refreshed.ok, true);
  assert.equal(refreshCount, 1, "expired access token should refresh before usage read");
  assert.equal(openSecret(saved.access_token_enc), "access-1");
  assert.equal(openSecret(saved.refresh_token_enc), "refresh-1");
  assert.equal(saved.claude_utilization.five_hour.utilization, 25);
  assert.equal(saved.claude_utilization.seven_day.utilization, 4);
  assert.equal(saved.last_usage_error, null, "a successful usage read should clear the stale card error");
  assert.ok(Date.parse(saved.usage_updated_at) > Date.parse(expired.usage_updated_at));

  const unauthorized = account("unauthorized");
  await store.insert("oauthAccounts", unauthorized);
  unauthorizedRemaining = 1;
  const beforeUsage = usageCount;
  await readClaudeObservation({ store, account: unauthorized, kind: "usage" });
  saved = await store.get("oauthAccounts", unauthorized.id);
  assert.equal(usageCount - beforeUsage, 2, "401 should cause exactly one refresh-and-retry");
  assert.equal(openSecret(saved.access_token_enc), "access-2");
  assert.equal(openSecret(saved.refresh_token_enc), "refresh-2");

  const failed = account("failed", { lastError: null });
  await store.insert("oauthAccounts", failed);
  usageMode = "failure";
  const scheduler = startUsageRefreshScheduler({ store, intervalMs: 60_000, firstDelayMs: 3_600_000 });
  const outcome = await scheduler.tick();
  scheduler.stop();
  saved = await store.get("oauthAccounts", failed.id);
  assert.equal(outcome.failed, 1);
  assert.equal(saved.claude_utilization.five_hour.utilization, 0, "failed refresh must preserve the last verified quota snapshot");
  assert.equal(saved.usage_updated_at, failed.usage_updated_at);
  assert.ok(saved.last_usage_error, "failed refresh should remain visible on the account card");
  console.log("PASS expired token refresh, 401 retry, quota persistence, stale error clearing, and failure snapshot preservation");
} finally {
  server.close();
  await rm(root, { recursive: true, force: true });
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}
