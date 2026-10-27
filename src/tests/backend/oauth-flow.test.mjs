import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { JsonStore } from "../../backend/store.mjs";
import { oauthAuthorizeUrl, oauthConfig, oauthExchange, oauthRefresh } from "../../backend/integrations.mjs";
import { exchangeClaudeAuthorization, startClaudeAuthorization } from "../../backend/claude-onboarding.mjs";
import { environmentProxyUrl } from "../../backend/proxy-transport.mjs";

const requested = [];
let tokenMode = "invalid";
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  const contentType = String(req.headers["content-type"] || "");
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  requested.push({ url: req.url, method: req.method, contentType, data });
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.url === "/token") {
    if (tokenMode === "invalid") return send(401, { error: "invalid_grant", error_description: "Invalid 'code' in request." });
    return send(200, {
      access_token: "sk-ant-oat01-oauth-flow-fixture-token",
      refresh_token: "sk-ant-ort01-oauth-flow-fixture-refresh",
      expires_in: 3600,
    });
  }
  if (req.url === "/profile") {
    return send(200, {
      email: "Flow.User@example.test",
      account_uuid: "flow-user-uuid",
      subscription: { type: "max" },
    });
  }
  send(404, { error: "not_found" });
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;

const envNames = [
  "OAUTH_AUTHORIZE_URL", "OAUTH_TOKEN_ENDPOINT", "OAUTH_TOKEN_URL", "OAUTH_REDIRECT_URI", "OAUTH_SCOPES",
  "OAUTH_LOGIN_AUTHORIZE_URL", "OAUTH_LOGIN_TOKEN_ENDPOINT", "OAUTH_LOGIN_TOKEN_URL", "OAUTH_LOGIN_REDIRECT_URI", "OAUTH_LOGIN_SCOPES",
  "OAUTH_SETUP_TOKEN_AUTHORIZE_URL", "OAUTH_SETUP_TOKEN_TOKEN_ENDPOINT", "OAUTH_SETUP_TOKEN_TOKEN_URL", "OAUTH_SETUP_TOKEN_REDIRECT_URI", "OAUTH_SETUP_TOKEN_SCOPES",
  "OAUTH_CLIENT_ID", "OAUTH_CLIENT_SECRET", "OAUTH_USERINFO_URL", "OAUTH_USERINFO_ENDPOINT", "OAUTH_TIMEOUT_MS", "OAUTH_TOKEN_ENCRYPTION_KEY",
];
const savedEnv = new Map(envNames.map((name) => [name, process.env[name]]));
const restoreEnvironment = () => {
  for (const [name, value] of savedEnv) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
};
for (const name of envNames) delete process.env[name];
process.env.OAUTH_TIMEOUT_MS = "2000";
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "oauth-flow-test-encryption-key-32-bytes";

const root = await mkdtemp(path.join(tmpdir(), "claude-oauth-flow-"));
let testCount = 0;
async function test(name, run) {
  await run();
  testCount += 1;
  console.log(`PASS ${name}`);
}
async function storeAt(name) {
  const store = new JsonStore(path.join(root, `${name}.json`));
  await store.init();
  return store;
}

try {
  await test("login and setup_token use the observed target endpoints", () => {
    const login = oauthConfig("anthropic", "login");
    assert.equal(login.authorizeUrl, "https://claude.ai/oauth/authorize");
    assert.equal(login.tokenUrl, "https://console.anthropic.com/v1/oauth/token");
    assert.equal(login.redirectUri, "https://console.anthropic.com/oauth/code/callback");
    assert.equal(login.scopes, "user:inference user:profile user:sessions:claude_code user:mcp_servers user:file_upload");
    assert.equal(login.tokenUrl.includes("/api/oauth/token"), false);

    const setup = oauthConfig("anthropic", "setup_token");
    assert.equal(setup.authorizeUrl, "https://claude.com/cai/oauth/authorize");
    assert.equal(setup.tokenUrl, "https://platform.claude.com/v1/oauth/token");
    assert.equal(setup.redirectUri, "https://platform.claude.com/oauth/code/callback");
    assert.equal(setup.scopes, "user:inference");

    const loginUrl = new URL(oauthAuthorizeUrl("anthropic", "a".repeat(32), {
      oauthFlow: "login", codeChallenge: "login-challenge", codeChallengeMethod: "S256",
    }).url);
    assert.deepEqual([...loginUrl.searchParams.keys()], [
      "code", "client_id", "response_type", "redirect_uri", "scope", "code_challenge", "code_challenge_method", "state",
    ]);
    assert.equal(loginUrl.searchParams.get("code"), "true");
    assert.equal(loginUrl.searchParams.get("redirect_uri"), "https://console.anthropic.com/oauth/code/callback");

    const setupUrl = new URL(oauthAuthorizeUrl("anthropic", "b".repeat(32), {
      oauthFlow: "setup_token", codeChallenge: "setup-challenge", codeChallengeMethod: "S256",
    }).url);
    assert.equal(setupUrl.origin, "https://claude.com");
    assert.equal(setupUrl.pathname, "/cai/oauth/authorize");
    assert.equal(setupUrl.searchParams.get("redirect_uri"), "https://platform.claude.com/oauth/code/callback");
    assert.equal(setupUrl.searchParams.get("scope"), "user:inference");
  });

  await test("external OAuth traffic follows HTTPS_PROXY while loopback stays direct", () => {
    const env = {
      HTTPS_PROXY: "http://127.0.0.1:7890",
      https_proxy: "http://127.0.0.1:7891",
      HTTP_PROXY: "http://127.0.0.1:7892",
      ALL_PROXY: "socks5://127.0.0.1:7893",
      NO_PROXY: "localhost,127.0.0.1",
    };
    assert.equal(
      environmentProxyUrl("https://console.anthropic.com/v1/oauth/token", env),
      "http://127.0.0.1:7890",
    );
    assert.equal(
      environmentProxyUrl("http://console.anthropic.com/v1/oauth/token", env),
      "http://127.0.0.1:7892",
    );
    assert.equal(
      environmentProxyUrl("https://example.test/v1/oauth/token", { ALL_PROXY: "socks5://127.0.0.1:7893" }),
      "socks5://127.0.0.1:7893",
    );
    assert.equal(environmentProxyUrl("http://127.0.0.1:4000/token", env), undefined);
    assert.equal(environmentProxyUrl("https://example.test/token", { ...env, NO_PROXY: "example.test" }), undefined);
  });

  await test("authorization-code exchange and refresh send the Claude Code JSON contract", async () => {
    process.env.OAUTH_TOKEN_ENDPOINT = `${base}/token`;
    tokenMode = "valid";
    const exchange = await oauthExchange({
      code: "json-code", state: "json-state", codeVerifier: "json-verifier", oauthFlow: "login",
    });
    assert.equal(exchange.ok, true);
    const loginCall = requested.at(-1);
    assert.equal(loginCall.contentType, "application/json");
    assert.deepEqual(loginCall.data, {
      grant_type: "authorization_code",
      code: "json-code",
      redirect_uri: "https://console.anthropic.com/oauth/code/callback",
      client_id: "9d1c250a-e61b-44d9-88ed-5944d1962f5e",
      code_verifier: "json-verifier",
      state: "json-state",
    });

    const setupExchange = await oauthExchange({
      code: "setup-code", state: "setup-state", codeVerifier: "setup-verifier", oauthFlow: "setup_token", expiresIn: 31536000,
    });
    assert.equal(setupExchange.ok, true);
    const setupCall = requested.at(-1);
    assert.equal(setupCall.contentType, "application/json");
    assert.equal(setupCall.data.grant_type, "authorization_code");
    assert.equal(setupCall.data.redirect_uri, "https://platform.claude.com/oauth/code/callback");
    assert.equal(setupCall.data.expires_in, 31536000);

    const refreshed = await oauthRefresh("refresh-token-json", { oauthFlow: "login" });
    assert.equal(refreshed.ok, true);
    const refreshCall = requested.at(-1);
    assert.equal(refreshCall.contentType, "application/json");
    assert.deepEqual(refreshCall.data, {
      grant_type: "refresh_token",
      refresh_token: "refresh-token-json",
      client_id: "9d1c250a-e61b-44d9-88ed-5944d1962f5e",
      scope: "user:inference user:profile user:sessions:claude_code user:mcp_servers user:file_upload",
    });
  });

  await test("failed upstream exchanges release the state; success consumes it and creates the account", async () => {
    process.env.OAUTH_TOKEN_ENDPOINT = `${base}/token`;
    process.env.OAUTH_USERINFO_URL = `${base}/profile`;
    tokenMode = "invalid";
    const store = await storeAt("exchange");
    const user = { id: "oauth-flow-admin", role: "admin" };
    const started = await startClaudeAuthorization({ store, user, input: { provider: "anthropic", oauth_flow: "login" } });
    assert.deepEqual(Object.keys(started), ["url", "state", "expires_in", "oauth_flow"]);
    assert.match(started.state, /^[0-9a-f]{32}$/);
    assert.equal(started.expires_in, 600);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await assert.rejects(
        () => exchangeClaudeAuthorization({ store, user, input: { code: "fake-code", pending_state: started.state } }),
        (error) => error?.status === 502 && error?.code === "oauth_exchange_failed",
      );
      const state = await store.read();
      const row = state.oauthStates.find((item) => item.state === started.state);
      assert.equal(row.consumed_at, null);
      assert.equal(row.claimed_at, null);
    }

    tokenMode = "valid";
    const created = await exchangeClaudeAuthorization({ store, user, input: { code: "fake-code", pending_state: started.state } });
    // 目标站 oauth 账号 id 是裸 UUID（实测 GET /api/admin/oauth-accounts 返回
    // 318fdcd4-45e0-444f-8abc-63fa77e0a13a），带 oauth_ 前缀会被 per-account
    // 路由判为不可见并回 403，所以这里断言裸 UUID 形状。
    assert.match(created.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    assert.equal(created.name, "Flow.User");
    assert.equal(created.email, "Flow.User@example.test");
    assert.equal(created.account_uuid, "flow-user-uuid");
    assert.equal(created.oauth_flow, "login");
    assert.equal(created.credential_kind, "oauth");
    const after = await store.read();
    assert.ok(after.oauthStates.find((item) => item.state === started.state).consumed_at);
    assert.equal(after.oauthAccounts.length, 1);
    const profileCall = requested.at(-1);
    assert.equal(profileCall.url, "/profile");
    const successCall = [...requested].reverse().find((call) => call.url === "/token");
    assert.equal(successCall.contentType, "application/json");
    assert.equal(successCall.data.redirect_uri, "https://console.anthropic.com/oauth/code/callback");

    await assert.rejects(
      () => exchangeClaudeAuthorization({ store, user, input: { code: "fake-code", pending_state: started.state } }),
      (error) => error?.status === 400 && error?.code === "oauth_state_invalid",
    );
  });

  console.log(`PASS: ${testCount} OAuth flow contract tests`);
} finally {
  restoreEnvironment();
  await new Promise((resolve) => server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
