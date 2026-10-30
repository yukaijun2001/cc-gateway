import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleExtendedAdminApi } from "../../server/compat/backend/extended-api.mjs";
import { claudeOAuthTlsProfile, oauthExchange, openSecret, sealSecret } from "../../server/compat/backend/integrations.mjs";
import { JsonStore } from "../../server/compat/backend/store.mjs";

const TEST_KEY = "oauth-exchange-api-fixture-encryption-key";
const FAKE_CODE = "fixture-authorization-code-never-real";
const FAKE_ACCESS_TOKEN = "fixture-access-token-never-real";
const FAKE_REFRESH_TOKEN = "fixture-refresh-token-never-real";
const INPUT = { name: "OAuth fixture account", provider: "anthropic", inference_backend: "docker", outbound_proxy_mode: "direct" };

test("OAuth uTLS transport selects compact HTTP/1.1 profile", async () => {
  let captured;
  const result = await oauthExchange({
    provider: "anthropic",
    code: "fixture-code",
    codeVerifier: "fixture-verifier",
    state: "fixture-state",
    oauthFingerprint: "cliproxyapi",
    env: {
      OAUTH_HTTP_TRANSPORT: "utls",
      OAUTH_LOGIN_TOKEN_ENDPOINT: "https://oauth-fixture.invalid/token",
      OAUTH_LOGIN_REDIRECT_URI: "http://localhost:54545/callback",
      OAUTH_CLIENT_ID: "fixture-client",
      OAUTH_TIMEOUT_MS: "1000",
    },
    fetchImpl: async (_url, options) => {
      captured = options;
      return new Response(JSON.stringify({ access_token: "fixture-token" }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  assert.equal(result.ok, true);
  assert.deepEqual({cipher_suites:captured.tlsProfile.cipher_suites,extensions:captured.tlsProfile.extensions,curves:captured.tlsProfile.curves,point_formats:captured.tlsProfile.point_formats,signature_algorithms:captured.tlsProfile.signature_algorithms,alpn_protocols:captured.tlsProfile.alpn_protocols,supported_versions:captured.tlsProfile.supported_versions,key_share_groups:captured.tlsProfile.key_share_groups,psk_modes:captured.tlsProfile.psk_modes}, claudeOAuthTlsProfile());
  assert.deepEqual(captured.tlsProfile.alpn_protocols, []);
  assert.equal(captured.decodeResponse, true);
  assert.equal(captured.httpVersion, "1.1");
  assert.equal(captured.allowConnectionHeader, true);
  assert.ok(!captured.tlsProfile.extensions.includes(16));
  assert.deepEqual(captured.tlsProfile.supported_versions, [772, 771]);
  assert.deepEqual(captured.headerOrder, ["Accept", "Content-Type", "User-Agent", "Content-Length", "Accept-Encoding", "Host", "Connection"]);
  assert.equal(captured.headers["user-agent"], "axios/1.15.2");
  assert.equal(captured.headers["accept-encoding"], "gzip, compress, deflate, br");
  assert.equal(captured.headers.connection, "close");
});

test("OAuth curl fallback pins HTTP/1.1 and enables compressed-body decoding", async () => {
  let captured;
  const result = await oauthExchange({
    provider: "anthropic", code: "fixture-code", codeVerifier: "fixture-verifier", state: "fixture-state",
    env: {
      OAUTH_HTTP_TRANSPORT: "curl",
      OAUTH_LOGIN_TOKEN_ENDPOINT: "https://oauth-fixture.invalid/token",
      OAUTH_LOGIN_REDIRECT_URI: "http://localhost:54545/callback",
      OAUTH_CLIENT_ID: "fixture-client",
      OAUTH_TIMEOUT_MS: "1000",
    },
    fetchImpl: async (_url, options) => {
      captured = options;
      return new Response(JSON.stringify({ access_token: "fixture-token" }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(captured.httpVersion, "1.1");
  assert.equal(captured.allowConnectionHeader, true);
  assert.equal(captured.compressed, true);
  assert.equal(captured.headers["user-agent"], "axios/1.15.2");
  assert.equal(captured.headers.connection, "close");
});

async function call(store, action, payload, user = { id: "oauth-fixture-admin", role: "admin" }) {
  let status;
  let body;
  const req = { method: "POST", headers: {} };
  const res = { req };
  const handled = await handleExtendedAdminApi({
    req, res, store,
    url: new URL(`http://127.0.0.1/api/admin/oauth-accounts/${action}`),
    u: user,
    readJson: async () => payload,
    json: (_res, nextStatus, value) => { status = nextStatus; body = structuredClone(value); return true; },
    error: (_res, nextStatus, code, message = code) => { status = nextStatus; body = { error: code, message }; return true; },
    text: () => { throw new Error("Unexpected non-JSON OAuth response"); },
  });
  assert.equal(handled, true);
  return { status, body };
}

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "oauth-exchange-api-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const requests = [];
  let tokenResponse = () => ({ status: 200, body: { access_token: FAKE_ACCESS_TOKEN, refresh_token: FAKE_REFRESH_TOKEN, expires_in: 3600 } });
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const payload = raw ? JSON.parse(raw) : null;
    requests.push({ method: req.method, path: req.url, payload });
    const response = req.url === "/token"
      ? tokenResponse(payload)
      : req.url === "/profile"
        ? { status: 200, body: { email: "fixture@example.test", account_uuid: "fixture-account-uuid", organization_uuid: "fixture-organization-uuid" } }
        : req.url === "/roles"
          ? { status: 200, body: { roles: [] } }
        : { status: 404, body: { error: "unexpected_fixture_route" } };
    if (response.disconnect) { res.destroy(); return; }
    if (response.hang) return;
    res.writeHead(response.status, { "content-type": response.text === undefined ? "application/json" : "text/html" });
    res.end(response.text ?? JSON.stringify(response.body));
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  const origin = `http://127.0.0.1:${server.address().port}`;
  // Pin every upstream used by this login flow to this local fixture. Tests
  // neither load deployment .env files nor contact a real OAuth service.
  const env = {
    NODE_ENV: "test", LICENSE_ENFORCEMENT_ENABLED: "false", LICENSE_ENFORCEMENT: "false",
    SECRET_FILES_DIR: join(directory, "unused-secrets"),
    OAUTH_TOKEN_ENCRYPTION_KEY: TEST_KEY, OAUTH_CLIENT_ID: "fixture-public-client", OAUTH_CLIENT_SECRET: "", OAUTH_CLIENT_SECRET_FILE: "",
    OAUTH_LOGIN_AUTHORIZE_URL: `${origin}/authorize`, OAUTH_LOGIN_TOKEN_ENDPOINT: `${origin}/token`,
    OAUTH_LOGIN_TOKEN_URL: `${origin}/token`, OAUTH_LOGIN_REDIRECT_URI: `${origin}/callback`,
    OAUTH_SETUP_TOKEN_AUTHORIZE_URL: `${origin}/authorize`, OAUTH_SETUP_TOKEN_TOKEN_ENDPOINT: `${origin}/token`,
    OAUTH_SETUP_TOKEN_TOKEN_URL: `${origin}/token`, OAUTH_SETUP_TOKEN_REDIRECT_URI: `${origin}/callback`,
    OAUTH_LOGIN_SCOPES: "user:inference user:profile", OAUTH_SETUP_TOKEN_SCOPES: "user:inference",
    OAUTH_USERINFO_URL: `${origin}/profile`, OAUTH_USERINFO_ENDPOINT: `${origin}/profile`,
    OAUTH_ROLES_URL: `${origin}/roles`, OAUTH_CLAUDE_CLI_ROLES_URL: `${origin}/roles`,
    OAUTH_HTTP_TRANSPORT: "fetch", OAUTH_TIMEOUT_MS: "2000",
  };
  const previous = new Map(Object.keys(env).map((name) => [name, process.env[name]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [name, value] of previous) { if (value === undefined) delete process.env[name]; else process.env[name] = value; } });
  const filePath = join(directory, "store.json");
  const store = await new JsonStore(filePath).init();
  return { store, filePath, requests, origin, setTokenResponse(value) { tokenResponse = value; } };
}

async function authorize(f) {
  const result = await call(f.store, "auth-url", { ...INPUT, oauth_flow: "login" });
  assert.equal(result.status, 200);
  const authorizationUrl = new URL(result.body.url);
  assert.equal(authorizationUrl.origin, f.origin);
  assert.equal(authorizationUrl.searchParams.get("state"), result.body.state);
  assert.equal(authorizationUrl.searchParams.get("code_challenge_method"), "S256");
  const pending = (await f.store.collection("oauthStates")).find((row) => row.state === result.body.state);
  assert.ok(pending);
  assert.match(pending.code_verifier, /^v1\./);
  const verifier = openSecret(pending.code_verifier);
  assert.ok(verifier);
  assert.equal(authorizationUrl.searchParams.get("code_challenge"), createHash("sha256").update(verifier).digest("base64url"));
  return { state: result.body.state, pending, verifier };
}

function exchange(store, state) {
  return call(store, "exchange", { ...INPUT, code: `${FAKE_CODE}#${state}`, pending_state: state });
}

test("vendor auth-url omits the non-editable inference backend", { concurrency: false }, async (t) => {
  const f = await fixture(t);
  const vendor = { id: "oauth-fixture-vendor", role: "vendor", vendor_role: "standard", status: "active" };
  const rejected = await call(f.store, "auth-url", { provider: "anthropic", oauth_flow: "login", inference_backend: "native" }, vendor);
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.error, "inference_backend is not editable by vendors");
  const accepted = await call(f.store, "auth-url", { provider: "anthropic", oauth_flow: "login", outbound_proxy_mode: "direct" }, vendor);
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  assert.match(accepted.body.url, /^http:\/\/127\.0\.0\.1:\d+\/authorize\?/);
  const pending = (await f.store.collection("oauthStates")).find((row) => row.state === accepted.body.state);
  assert.equal(pending.owner_user_id, vendor.id);
});

test("OAuth account creation HTTP contract", { concurrency: false }, async (t) => {
  await t.test("auth-url and exchange persist one encrypted Docker account and consume state once", async (t) => {
    const f = await fixture(t);
    const authorization = await authorize(f);
    const result = await exchange(f.store, authorization.state);
    assert.equal(result.status, 201, JSON.stringify(result.body));
    const tokenRequests = f.requests.filter((request) => request.path === "/token");
    assert.equal(tokenRequests.length, 1);
    assert.deepEqual(tokenRequests[0].payload, {
      grant_type: "authorization_code", code: FAKE_CODE, redirect_uri: `${f.origin}/callback`,
      client_id: "fixture-public-client", code_verifier: authorization.verifier, state: authorization.state,
    });
    const profile = f.requests.find((request) => request.path === "/profile");
    const roles = f.requests.find((request) => request.path === "/roles");
    assert.ok(profile && roles, "successful exchange should issue advisory profile and roles lookups");
    const persisted = await new JsonStore(f.filePath).init();
    const accounts = await persisted.collection("oauthAccounts");
    assert.equal(accounts.length, 1);
    assert.equal(accounts[0].id, result.body.id);
    assert.equal(accounts[0].name, INPUT.name);
    assert.equal(accounts[0].inference_backend, "docker");
    assert.equal(accounts[0].email, "fixture@example.test");
    assert.equal(openSecret(accounts[0].access_token_enc), FAKE_ACCESS_TOKEN);
    assert.equal(openSecret(accounts[0].refresh_token_enc), FAKE_REFRESH_TOKEN);
    const pending = await persisted.get("oauthStates", authorization.pending.id);
    assert.ok(pending.consumed_at);
    assert.equal(pending.claimed_at, null);
    assert.ok(!JSON.stringify(result.body).includes(FAKE_ACCESS_TOKEN));
    assert.ok(!JSON.stringify(result.body).includes(FAKE_REFRESH_TOKEN));
    const replay = await exchange(f.store, authorization.state);
    assert.equal(replay.status, 400);
    assert.equal(f.requests.filter((request) => request.path === "/token").length, 1);
    assert.equal((await f.store.collection("oauthAccounts")).length, 1);
  });

  const failures = [
    { status: 400, upstreamError: "invalid_grant", message: /授权码|授权链接|重新授权/ },
    { status: 403, upstreamError: "access_denied", message: /拒绝|访问|地区|代理|IP/i },
    { status: 429, upstreamError: "rate_limit_error", message: /频繁|限流|限速|稍后/ },
    { status: 500, upstreamError: "server_error", message: /上游|服务|稍后/ },
    { status: 503, upstreamError: "temporarily_unavailable", message: /上游|服务|稍后/ },
  ];
  for (const failure of failures) {
    await t.test(`upstream ${failure.status} returns safe Chinese diagnostics and releases the state claim${failure.status === 503 ? "; same-state retry succeeds exactly once" : ""}`, async (t) => {
      const f = await fixture(t);
      const authorization = await authorize(f);
      f.setTokenResponse((payload) => ({ status: failure.status, body: {
        error: failure.upstreamError,
        error_description: `Do not return upstream credentials: ${FAKE_CODE} ${FAKE_ACCESS_TOKEN} ${FAKE_REFRESH_TOKEN}`,
        access_token: FAKE_ACCESS_TOKEN, refresh_token: FAKE_REFRESH_TOKEN,
        request: { code: payload.code, state: payload.state, code_verifier: payload.code_verifier },
      } }));
      const result = await exchange(f.store, authorization.state);
      assert.equal(result.status, 502);
      assert.equal(result.body.error, "Token exchange failed");
      assert.equal(result.body.code, "oauth_exchange_failed");
      assert.equal(result.body.upstream_status, failure.status);
      assert.match(result.body.message, /[\u4e00-\u9fff]/);
      assert.match(result.body.message, failure.message);
      if (failure.status === 429) {
        assert.equal(result.body.message, "OAuth Token 端点返回 HTTP 429（请求受限），可能与服务端限速或出口访问策略有关，不代表账号额度耗尽；请稍后重试并核对出口");
      }
      const serialized = JSON.stringify(result.body);
      for (const secret of [FAKE_CODE, FAKE_ACCESS_TOKEN, FAKE_REFRESH_TOKEN, authorization.verifier, authorization.state]) {
        assert.ok(!serialized.includes(secret), "An upstream credential or OAuth state leaked into the API response");
      }
      assert.ok(!serialized.includes("Do not return upstream credentials"));
      assert.equal(f.requests.filter((request) => request.path === "/token").length, 1);
      assert.equal((await f.store.collection("oauthAccounts")).length, 0);
      const pending = await f.store.get("oauthStates", authorization.pending.id);
      assert.equal(pending.claimed_at, null);
      assert.equal(pending.consumed_at, null);
      if (failure.status === 503) {
        f.setTokenResponse(() => ({ status: 200, body: { access_token: FAKE_ACCESS_TOKEN, refresh_token: FAKE_REFRESH_TOKEN, expires_in: 3600 } }));
        const retry = await exchange(f.store, authorization.state);
        assert.equal(retry.status, 201);
        const consumed = await f.store.get("oauthStates", authorization.pending.id);
        assert.ok(consumed.consumed_at);
        assert.equal(consumed.claimed_at, null);
        assert.equal((await exchange(f.store, authorization.state)).status, 400);
        assert.equal(f.requests.filter((request) => request.path === "/token").length, 2);
        assert.equal((await f.store.collection("oauthAccounts")).length, 1);
        assert.equal((await f.store.get("oauthStates", authorization.pending.id)).consumed_at, consumed.consumed_at);
      }
    });
  }

  await t.test("unknown upstream error strings and raw HTML never echo into API diagnostics", async (t) => {
    const f = await fixture(t);
    const authorization = await authorize(f);
    const echo = `unknown-upstream-echo ${FAKE_CODE} ${FAKE_ACCESS_TOKEN} ${FAKE_REFRESH_TOKEN} ${authorization.verifier} ${authorization.state}`;
    for (const response of [
      { status: 418, body: { error: echo, message: echo } },
      { status: 502, text: `<html><body>${echo}</body></html>` },
    ]) {
      f.setTokenResponse(() => response);
      const result = await exchange(f.store, authorization.state);
      assert.equal(result.status, 502);
      assert.equal(result.body.error, "Token exchange failed");
      assert.equal(result.body.code, "oauth_exchange_failed");
      assert.equal(result.body.upstream_status, response.status);
      assert.match(result.body.message, /[\u4e00-\u9fff]/);
      assert.equal(result.body.upstream_error, undefined);
      const serialized = JSON.stringify(result.body);
      for (const fragment of [...echo.split(" "), "<html>", "<body>"]) assert.ok(!serialized.includes(fragment));
      const pending = await f.store.get("oauthStates", authorization.pending.id);
      assert.equal(pending.claimed_at, null);
      assert.equal(pending.consumed_at, null);
    }
    assert.equal((await f.store.collection("oauthAccounts")).length, 0);
    assert.equal(f.requests.filter((request) => request.path === "/token").length, 2);
  });

  await t.test("an undecryptable PKCE verifier is rejected before any upstream request and releases the claim", async (t) => {
    const f = await fixture(t);
    const authorization = await authorize(f);
    const unreadable = sealSecret(authorization.verifier, { env: { OAUTH_TOKEN_ENCRYPTION_KEY: "different-fixture-encryption-key" } });
    assert.equal(openSecret(unreadable), null);
    await f.store.update("oauthStates", authorization.pending.id, (row) => ({ ...row, code_verifier: unreadable }));
    const result = await exchange(f.store, authorization.state);
    assert.equal(result.body.code, "oauth_verifier_unavailable");
    assert.ok(result.status >= 400 && result.status < 600);
    assert.match(result.body.message, /[\u4e00-\u9fff]/);
    assert.equal(f.requests.length, 0);
    assert.equal((await f.store.collection("oauthAccounts")).length, 0);
    const pending = await f.store.get("oauthStates", authorization.pending.id);
    assert.equal(pending.claimed_at, null);
    assert.equal(pending.consumed_at, null);
  });

  for (const failure of [
    { code: "oauth_timeout", response: { hang: true }, message: /超时/ },
    { code: "oauth_network_error", response: { disconnect: true }, message: /网络|连接|代理|DNS/i },
  ]) {
    await t.test(`${failure.code} is classified safely and releases the authorization claim`, async (t) => {
      const f = await fixture(t);
      const authorization = await authorize(f);
      f.setTokenResponse(() => failure.response);
      if (failure.response.hang) process.env.OAUTH_TIMEOUT_MS = "100";
      const result = await exchange(f.store, authorization.state);
      assert.ok([502, 504].includes(result.status));
      assert.equal(result.body.code, failure.code);
      assert.equal(result.body.upstream_status, null);
      assert.match(result.body.message, failure.message);
      const serialized = JSON.stringify(result.body);
      for (const secret of [FAKE_CODE, authorization.verifier, authorization.state]) {
        assert.ok(!serialized.includes(secret), "Network errors must not disclose authorization request data");
      }
      assert.equal((await f.store.collection("oauthAccounts")).length, 0);
      const pending = await f.store.get("oauthStates", authorization.pending.id);
      assert.equal(pending.claimed_at, null);
      assert.equal(pending.consumed_at, null);
    });
  }
});
