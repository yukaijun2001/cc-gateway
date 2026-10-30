import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import yaml from "js-yaml";
import { oauthConfig } from "../../server/compat/backend/integrations.mjs";

const root = new URL("../../", import.meta.url);
const compose = yaml.load(readFileSync(new URL("docker/compose.yml", root), "utf8"));
const appEnvironment = compose.services.gateway.environment;
const commonScript = readFileSync(new URL("docker/scripts/common.sh", root), "utf8");
const cleanEnvironment = { SECRET_FILES_DIR: "/nonexistent/oauth-config-test-secrets" };
const optionalKeys = [
  "OAUTH_AUTHORIZE_URL", "OAUTH_TOKEN_ENDPOINT", "OAUTH_TOKEN_URL",
  "OAUTH_USERINFO_URL", "OAUTH_USERINFO_ENDPOINT", "OAUTH_ROLES_URL", "OAUTH_CLAUDE_CLI_ROLES_URL", "OAUTH_CLIENT_ID",
  "OAUTH_REDIRECT_URI", "OAUTH_SCOPES",
  ...["LOGIN", "SETUP_TOKEN"].flatMap((flow) =>
    ["AUTHORIZE_URL", "TOKEN_ENDPOINT", "TOKEN_URL", "REDIRECT_URI", "SCOPES"].map((key) => `OAUTH_${flow}_${key}`)),
];

// Resolve only the simple OAuth substitutions being tested; never load a
// deployment .env, secrets, Docker daemon or live upstream credentials.
function containerOAuthEnvironment(deployment = {}) {
  const environment = { ...cleanEnvironment };
  for (const key of [...optionalKeys, "OAUTH_HTTP_TRANSPORT", "OAUTH_TIMEOUT_MS"]) {
    const match = /^\$\{([A-Z_]+):-([^}]*)\}$/.exec(String(appEnvironment[key] ?? ""));
    assert.ok(match, `${key} must be explicitly forwarded by Compose`);
    assert.equal(match[1], key);
    environment[key] = deployment[key] || match[2];
  }
  return environment;
}

function templateEnvironment(relativePath) {
  const source = readFileSync(new URL(relativePath, root), "utf8");
  return { ...cleanEnvironment, ...Object.fromEntries(source.split(/\r?\n/).flatMap((line) => {
    const match = /^(OAUTH_[A-Z_]+)=(.*)$/.exec(line);
    return match ? [[match[1], match[2].trim()]] : [];
  })) };
}

test("Docker forwards OAuth timeout and endpoint overrides into the real adapter config", () => {
  const env = containerOAuthEnvironment({
    OAUTH_TIMEOUT_MS: "23000",
    OAUTH_TOKEN_ENDPOINT: "https://oauth-fixture.invalid/token",
    OAUTH_LOGIN_TOKEN_ENDPOINT: "https://oauth-fixture.invalid/login-token",
    OAUTH_SETUP_TOKEN_REDIRECT_URI: "https://oauth-fixture.invalid/setup-callback",
    OAUTH_CLIENT_ID: "fixture-client",
    OAUTH_USERINFO_URL: "https://oauth-fixture.invalid/profile",
  });
  const login = oauthConfig("anthropic", "login", { env });
  const setup = oauthConfig("anthropic", "setup_token", { env });
  assert.equal(login.timeoutMs, 23000);
  assert.equal(login.tokenUrl, "https://oauth-fixture.invalid/login-token");
  assert.equal(setup.tokenUrl, "https://oauth-fixture.invalid/token");
  assert.equal(setup.redirectUri, "https://oauth-fixture.invalid/setup-callback");
  assert.equal(login.clientId, "fixture-client");
  assert.equal(login.userInfoUrl, "https://oauth-fixture.invalid/profile");
});

test("blank Docker overrides preserve both OAuth flows and the existing transport default", () => {
  const env = containerOAuthEnvironment();
  assert.equal(env.OAUTH_HTTP_TRANSPORT, "utls");
  for (const flow of ["login", "setup_token"]) {
    assert.deepEqual(oauthConfig("anthropic", flow, { env }), oauthConfig("anthropic", flow, { env: cleanEnvironment }));
  }
});

test("installer pins OAuth transport and timeout from its persisted env file", () => {
  assert.match(commonScript, /OAUTH_HTTP_TRANSPORT=\$\(env_value OAUTH_HTTP_TRANSPORT utls\)/);
  assert.match(commonScript, /OAUTH_TIMEOUT_MS=\$\(env_value OAUTH_TIMEOUT_MS 8000\)/);
  assert.equal(String(appEnvironment.OAUTH_HTTP_TRANSPORT), "${OAUTH_HTTP_TRANSPORT:-utls}");
});

test("host and Docker templates do not replace Claude callbacks or scopes with generic OIDC examples", () => {
  for (const template of ["src/.env.example", "docker/.env.example"]) {
    const env = templateEnvironment(template);
    for (const flow of ["login", "setup_token"]) {
      assert.deepEqual(oauthConfig("anthropic", flow, { env }), oauthConfig("anthropic", flow, { env: cleanEnvironment }), `${template}: ${flow}`);
    }
  }
});
