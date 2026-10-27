#!/usr/bin/env node
/** Live runtime readback plus real HTTP/PG license lifecycle in an owned table.
 * Temporary signing material is generated in memory and is never installed on
 * the running gateway or used to claim production license activation.
 */
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";
import { createRequire } from "node:module";
import { access, mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const profiles = [
  ["admin@local.test", "LocalAdmin@2026", "admin", null, "admin-login"],
  ["vendor-admin@local.test", "LocalVendorAdmin@2026", "vendor", "admin", "admin-login"],
  ["vendor@local.test", "LocalVendor@2026", "vendor", "standard", "admin-login"],
  ["viewer@local.test", "LocalViewer@2026", "account_viewer", null, "login"],
  ["user@local.test", "LocalUser@2026", "user", null, "login"],
];
const check = (condition, message) => { if (!condition) throw Object.assign(new Error(message), { safeDetail: true }); };
const instant = value => typeof value === "string" && Number.isFinite(Date.parse(value));

async function locateApplication(env) {
  const candidates = [env.SYSTEM_LICENSE_APP_ROOT, "/app", fileURLToPath(new URL("../../src/", import.meta.url))].filter(Boolean);
  for (const root of candidates) {
    try {
      await access(path.join(root, "server.mjs"));
      const require = createRequire(path.join(root, "package.json"));
      return { root, Pool: require("pg").Pool };
    } catch { /* try the next explicit source location */ }
  }
  throw Object.assign(new Error("Application server and pg dependency are required"), { safeDetail: true });
}

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

export async function verifySystemAndLicense({ env = process.env, log = console.log } = {}) {
  let stage = "initialization", failure, pool, ownedTable = false, directory, issuer, app, appBase;
  let childOutput = "", issuerError = false;
  const sessions = [];
  const runId = randomUUID();
  const table = `gateway_license_verify_${runId.replaceAll("-", "")}`;
  const liveBase = String(env.SYSTEM_LICENSE_LIVE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const protectedValues = [];
  const pass = message => log(`PASS ${message}`);
  async function request(base, pathname, { token, method = "GET", body } = {}) {
    const response = await fetch(`${base}${pathname}`, {
      method, redirect: "manual", signal: AbortSignal.timeout(12000),
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  }
  function publicResponse(result) {
    const encoded = JSON.stringify(result.body);
    for (const value of protectedValues) check(!encoded.includes(value), "License response exposed protected verification material");
    check(!/"(?:refresh_token|refresh_token_enc|private_key)"\s*:/.test(encoded), "License response exposed credential fields");
  }
  async function login(base, profile) {
    const response = await request(base, `/api/auth/${profile[4]}`, { method: "POST", body: { identifier: profile[0], password: profile[1] } });
    check(response.status === 200 && typeof response.body?.accessToken === "string", "A required test account could not log in");
    const token = response.body.accessToken;
    sessions.push({ base, token });
    const me = await request(base, "/api/auth/me", { token });
    check(me.status === 200 && me.body.email === profile[0] && me.body.role === profile[2] && (me.body.vendor_role ?? null) === profile[3], "Account identity or role projection mismatch");
    return token;
  }
  async function logout(session) {
    const result = await request(session.base, "/api/auth/logout", { token: session.token, method: "POST", body: {} });
    check(result.status === 200, "Verification logout failed");
    const stale = await request(session.base, "/api/auth/me", { token: session.token });
    check(stale.status === 401, "Verification session remained active after logout");
    sessions.splice(sessions.indexOf(session), 1);
  }
  async function stopApplication() {
    if (!app || app.exitCode !== null || app.signalCode !== null) return;
    const child = app;
    await new Promise(resolve => {
      const timer = setTimeout(() => child.kill("SIGKILL"), 4000);
      child.once("exit", () => { clearTimeout(timer); resolve(); });
      child.kill("SIGTERM");
    });
  }
  try {
    const application = await locateApplication(env);
    check(Boolean(env.DATABASE_URL), "Run through the deployment entrypoint to supply DATABASE_URL");
    const packageMetadata = JSON.parse(await readFile(path.join(application.root, "package.json"), "utf8"));

    stage = "running gateway runtime and five-role readback";
    const anonymous = await request(liveBase, "/api/admin/system/info");
    check(anonymous.status === 401, "Runtime metadata must reject anonymous access");
    let liveInfo;
    for (const profile of profiles) {
      const token = await login(liveBase, profile);
      const result = await request(liveBase, "/api/admin/system/info", { token });
      const license = await request(liveBase, "/api/admin/license/status", { token });
      if (profile[2] === "admin") {
        check(result.status === 200, "Platform runtime metadata could not be read");
        liveInfo = result.body;
        check(liveInfo.deployment === "docker", "Runtime metadata does not identify Docker deployment");
        check(liveInfo.version === packageMetadata.version && liveInfo.nodeVersion === process.version, "Runtime version does not match the running image");
        check(instant(liveInfo.builtAt) && instant(liveInfo.deployedAt) && instant(liveInfo.startedAt), "Build, deployment or startup timestamp is missing");
        check(liveInfo.commit === null || /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(liveInfo.commit), "Runtime commit must be a complete revision or null");
        check(Number.isInteger(liveInfo.uptimeSec) && liveInfo.uptimeSec >= 0, "Runtime uptime is invalid");
        check(license.status === 200 && typeof license.body.ok === "boolean" && typeof license.body.status === "string", "License status DTO is unavailable");
        check(license.body.signature === null && license.body.enforcement === "enforced"
          && license.body.access && typeof license.body.access.allowed === "boolean" && typeof license.body.access.blocked === "boolean",
        "License DTO exposed material or misrepresented production enforcement");
        check(Number.isInteger(license.body.counts?.users) && Number.isInteger(license.body.counts?.accounts), "License live counts are missing");
        check(license.body.capabilities?.format === "compact_jws", "License format capability missing");
        check(!license.body.ok || license.body.signature_present === true, "License was marked valid without a saved signature");
        publicResponse(license);
        pass(`running gateway runtime metadata and actual license status (${license.body.ok ? "signature valid" : "not active; no activation attempted"})`);
      } else {
        check(result.status === 403 && license.status === 403, "Non-platform role accessed runtime or license management");
      }
    }
    for (const session of [...sessions]) await logout(session);
    pass("five retained accounts, platform-only runtime/license ACL and live session cleanup");

    stage = "isolated PostgreSQL table ownership";
    check(/^gateway_license_verify_[a-f0-9]{32}$/.test(table), "Unsafe temporary table name");
    pool = new application.Pool({ connectionString: env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000 });
    // CREATE without IF NOT EXISTS proves this run owns the table. A collision
    // aborts without later dropping a pre-existing table; backend_state is never
    // read or modified by the isolated fixture lifecycle.
    await pool.query(`CREATE TABLE "${table}" (id SMALLINT PRIMARY KEY, state JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
    ownedTable = true;
    directory = await mkdtemp(path.join(tmpdir(), "gateway-license-live-"));
    await mkdir(path.join(directory, "secrets"));
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
    const encryptionKey = randomBytes(32).toString("base64url");
    const issuerKey = randomBytes(24).toString("base64url");
    const activationCode = randomBytes(24).toString("base64url");
    let refreshToken = randomBytes(24).toString("base64url");
    let issuerMode = "success", issuerStatusMode = "active", activeLicenseId = null, gatewayInstanceId = null, activations = 0, renewals = 0;
    protectedValues.push(encryptionKey, issuerKey, activationCode, refreshToken);
    const signed = overrides => {
      const now = Math.floor(Date.now() / 1000);
      const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "temporary-verifier" })).toString("base64url");
      const payload = Buffer.from(JSON.stringify({ iss: `fixture-${runId}`, aud: "gateway-license-test", sub: "temporary-test-customer", ver: "test-only", iat: now, exp: now + 3600, limits: { users: 100, accounts: 100 }, ...overrides })).toString("base64url");
      const input = `${header}.${payload}`;
      const value = `${input}.${sign("RSA-SHA256", Buffer.from(input), privateKey).toString("base64url")}`;
      protectedValues.push(value);
      return value;
    };
    issuer = http.createServer(async (req, res) => {
      const respond = (status, value) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(value)); };
      try {
        let raw = "";
        for await (const chunk of req) { raw += chunk; check(raw.length <= 32768, "Issuer request exceeded fixture limit"); }
        const body = JSON.parse(raw);
        check(req.method === "POST" && ["/license", "/license/status"].includes(req.url), "Issuer request path/method mismatch");
        check(req.headers.authorization === `Bearer ${issuerKey}`, "Issuer did not receive configured authentication");
        if (req.url === "/license/status") {
          if (issuerStatusMode === "outage") return respond(503, { error: "fixture_unavailable" });
          const current = body.jti === activeLicenseId;
          if (!current) return respond(200, { active: false, status: "not_found", expires_at: null, license_id: null });
          const status = issuerStatusMode;
          return respond(200, { active: status === "active", status, expires_at: new Date((Math.floor(Date.now() / 1000) + 3600) * 1000).toISOString(), license_id: activeLicenseId });
        }
        if (body.authorization_code === activationCode) activations++;
        else { check(body.refresh_token === refreshToken, "Issuer refresh credential mismatch"); renewals++; }
        if (issuerMode === "failure") return respond(503, { error: "fixture_unavailable" });
        refreshToken = randomBytes(24).toString("base64url");
        protectedValues.push(refreshToken);
        activeLicenseId = randomUUID();
        const license = signed({ jti: activeLicenseId, instance_id: gatewayInstanceId, application_id: "claude-gateway" });
        return respond(200, { license, refresh_token: refreshToken });
      } catch { issuerError = true; respond(400, { error: "fixture_request_invalid" }); }
    });
    await new Promise((resolve, reject) => { issuer.once("error", reject); issuer.listen(0, "127.0.0.1", resolve); });
    const issuerUrl = `http://127.0.0.1:${issuer.address().port}/license`;
    const appPort = await freePort();
    appBase = `http://127.0.0.1:${appPort}`;
    // Whitelist only the process essentials and explicit test configuration.
    // Do not inherit production Redis, Kafka, Vault, issuer or upstream secrets.
    const appEnv = {
      PATH: env.PATH || "/usr/local/bin:/usr/bin:/bin", HOME: directory,
      NODE_ENV: "production", HOST: "127.0.0.1", PORT: String(appPort),
      DATA_FILE: path.join(directory, "state.json"), SECRET_FILES_DIR: path.join(directory, "secrets"),
      STORAGE_BACKEND: "postgres", PERSISTENCE_BACKEND: "postgres", DATABASE_URL: env.DATABASE_URL,
      POSTGRES_STATE_TABLE: table, POSTGRES_POOL_MAX: "2", REDIS_URL: "",
      ENABLE_DEVELOPMENT_ACCOUNTS: "true", ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION: "true",
      LOCAL_AUTH_METHODS: "password_login", COOKIE_SECURE: "false", HTTP_ACCESS_LOG: "false", HTTP_ACCESS_LOG_FILE: "",
      ALERT_EVALUATION_ENABLED: "false", KAFKA_ENABLED: "false", KAFKA_TOPIC: "", DOCKER_METRICS_ENABLED: "false", HOST_METRICS_ENABLED: "false",
      OAUTH_TOKEN_ENCRYPTION_KEY: encryptionKey, LICENSE_MODE: "online", LICENSE_PUBLIC_KEY: publicPem,
      LICENSE_API_KEY: issuerKey, LICENSE_ISSUER: `fixture-${runId}`, LICENSE_AUDIENCE: "gateway-license-test",
      LICENSE_SERVER_URL: issuerUrl, LICENSE_TIMEOUT_MS: "1500", LICENSE_CLOCK_SKEW_SEC: "0",
      APP_DEPLOYMENT: "docker", APP_DEPLOYED_AT: liveInfo.deployedAt,
    };
    async function startApplication() {
      app = spawn(process.execPath, [path.join(application.root, "server.mjs")], { cwd: application.root, env: appEnv, stdio: ["ignore", "pipe", "pipe"] });
      const collect = chunk => { childOutput = `${childOutput}${chunk}`.slice(-65536); };
      app.stdout.on("data", collect); app.stderr.on("data", collect);
      let spawnError = false;
      app.once("error", () => { spawnError = true; });
      for (let attempt = 0; attempt < 200; attempt++) {
        check(!spawnError && app.exitCode === null && app.signalCode === null, "Isolated application failed to start");
        try { if ((await fetch(`${appBase}/readyz`, { signal: AbortSignal.timeout(250) })).ok) return; } catch {}
        await delay(50);
      }
      throw Object.assign(new Error("Isolated application readiness timed out"), { safeDetail: true });
    }
    const dbState = async () => (await pool.query(`SELECT state FROM "${table}" WHERE id=1`)).rows[0]?.state;
    const savedLicense = async () => (await dbState()).settings.find(row => row.key === "monitoring_license")?.value;
    const licenseRequest = (token, action, body = {}) => request(appBase, `/api/admin/license/${action}`, { token, method: "POST", body });

    stage = "isolated HTTP offline license verification";
    await startApplication();
    const token = await login(appBase, profiles[0]);
    const initial = await licenseRequest(token, "status");
    check(initial.status === 200 && initial.body.ok === false && initial.body.code === "license_required", "Fresh isolated database was not unlicensed");
    gatewayInstanceId = initial.body.instanceId;
    check(typeof gatewayInstanceId === "string" && /^[0-9a-f-]{36}$/i.test(gatewayInstanceId), "Fresh production instance ID is missing");
    check(initial.body.enforcement === "enforced" && initial.body.access?.allowed === false && initial.body.access?.blocked === true, "Unlicensed production access was not closed");
    const config = await request(appBase, "/api/admin/license/config", { token });
    check(config.status === 200 && config.body.source === "environment" && config.body.locked === true && config.body.enforcement === "enforced" && config.body.public_key === publicPem && config.body.api_key === "", "Production verifier configuration did not come from read-only environment trust roots");
    const configWrite = await request(appBase, "/api/admin/license/config", { token, method: "PUT", body: { public_key: publicPem } });
    check(configWrite.status === 403 && configWrite.body?.error === "license_config_locked", "Production administrator changed a locked trust root");
    const offline = signed({ limits: { users: 2, accounts: 0 }, instance_id: gatewayInstanceId, application_id: "claude-gateway" });
    const imported = await licenseRequest(token, "offline", { license_code: offline });
    check(imported.status === 200 && imported.body.ok === false && imported.body.code === "license_online_required", "Production accepted offline JWS import");
    publicResponse(imported);
    const state = await dbState();
    check(initial.body.counts.users === state.users.length && initial.body.counts.accounts === state.oauthAccounts.length && state.users.length >= 5, "License counts do not match isolated PostgreSQL state");
    check(!(await savedLicense())?.signature, "Rejected offline request changed license state");
    const blocked = await request(appBase, "/api/admin/request-logs?limit=1", { token });
    check(blocked.status === 402 && blocked.body?.error === "license_required", "Protected business API did not fail closed before activation");
    pass("production online-only policy, locked env trust roots, stable instance ID, real PostgreSQL counts and pre-activation HTTP 402");

    stage = "online issuer activation and encrypted PostgreSQL refresh state";
    const activated = await licenseRequest(token, "online", { license_server_url: issuerUrl, authorization_code: activationCode });
    check(activated.status === 200 && activated.body.ok === true && activated.body.mode === "online" && activations === 1 && !issuerError, "Online activation failed or did not reach the local issuer");
    check(activated.body.enforcement === "enforced" && activated.body.access?.allowed === true && activated.body.access?.blocked === false, "Successfully activated production license did not enable protected access");
    publicResponse(activated);
    let stored = await savedLicense();
    check(typeof stored.refresh_token_enc === "string" && stored.refresh_token_enc.length > 20 && stored.refresh_token_enc !== refreshToken && !Object.hasOwn(stored, "refresh_token"), "PostgreSQL did not seal the refresh credential");
    check(!JSON.stringify(await dbState()).includes(refreshToken) && !JSON.stringify(await dbState()).includes(activationCode), "Isolated PostgreSQL exposed a plaintext activation/refresh credential");
    const renewed = await licenseRequest(token, "refresh");
    check(renewed.body.ok === true && renewals === 1 && !issuerError, "Real online renewal did not use the issuer");
    publicResponse(renewed);
    const encryptedAfterRenewal = (await savedLicense()).refresh_token_enc;
    check(encryptedAfterRenewal !== stored.refresh_token_enc, "Rotated refresh credential was not persisted");
    const firstInfo = await request(appBase, "/api/admin/system/info", { token });
    await stopApplication();
    await startApplication();
    const afterRestart = await licenseRequest(token, "status");
    check(afterRestart.body.ok === true && afterRestart.body.mode === "online" && afterRestart.body.capabilities?.can_refresh === true, "Online license did not survive real server restart");
    const secondInfo = await request(appBase, "/api/admin/system/info", { token });
    check(Date.parse(secondInfo.body.startedAt) > Date.parse(firstInfo.body.startedAt), "Application restart did not change process startup metadata");
    check(secondInfo.body.deployedAt === firstInfo.body.deployedAt, "Restart changed deployment metadata");
    const renewedAfterRestart = await licenseRequest(token, "refresh");
    check(renewedAfterRestart.body.ok === true && renewals === 2, "Persisted encrypted renewal credential could not be reused after restart");
    pass("local issuer real POST activation/rotation and PostgreSQL encrypted license persistence across process restart");

    stage = "online failure preservation and public secret masking";
    stored = await savedLicense();
    issuerMode = "failure";
    const rejected = await licenseRequest(token, "refresh");
    check(rejected.body.ok === false && rejected.body.code === "license_refresh_failed" && renewals === 3, "Issuer failure was not reported");
    const kept = await savedLicense();
    check(kept.signature === stored.signature && kept.refresh_token_enc === stored.refresh_token_enc, "Renewal failure discarded the saved valid license or credential");
    const current = await licenseRequest(token, "status");
    check(current.body.ok === true && current.body.lastRefreshError?.code === "license_refresh_failed", "Status did not preserve valid license with separate refresh failure");
    publicResponse(current); publicResponse(rejected);
    for (const pathname of ["/api/admin/settings", "/api/admin/settings/monitoring_license"]) {
      const response = await request(appBase, pathname, { token });
      check(response.status === 200, "General settings readback failed");
      publicResponse(response);
      const row = Array.isArray(response.body) ? response.body.find(item => item.key === "monitoring_license") : response.body;
      check(row?.value?.managed_by === "/admin/license", "General settings did not redact the license state");
    }
    const writeBypass = await request(appBase, "/api/admin/settings/monitoring_license", { token, method: "PUT", body: { value: { ok: true } } });
    check(writeBypass.status === 400, "General settings bypassed license verification");

    stage = "issuer revocation and status endpoint outage fail closed";
    issuerMode = "success";
    issuerStatusMode = "revoked";
    await delay(10_100); // The production adapter intentionally caches status for at most ten seconds.
    const revoked = await licenseRequest(token, "status");
    check(revoked.status === 200 && revoked.body.ok === false && revoked.body.code === "license_revoked"
      && revoked.body.enforcement === "enforced" && revoked.body.access?.blocked === true,
    "Issuer revocation did not block the production license");
    const revokedRead = await request(appBase, "/api/admin/request-logs?limit=1", { token });
    check(revokedRead.status === 402 && revokedRead.body?.error === "license_revoked", "Revoked license did not block protected business API");
    issuerStatusMode = "outage";
    await delay(10_100);
    const unavailable = await licenseRequest(token, "status");
    check(unavailable.status === 200 && unavailable.body.ok === false && unavailable.body.code === "license_revocation_unavailable"
      && unavailable.body.access?.blocked === true,
    "Issuer status outage did not fail closed");
    const unavailableRead = await request(appBase, "/api/admin/request-logs?limit=1", { token });
    check(unavailableRead.status === 402 && unavailableRead.body?.error === "license_revocation_unavailable", "Status endpoint outage did not block protected business API");

    const vendor = await login(appBase, profiles[1]);
    for (const [method, action] of [["GET", "status"], ["POST", "refresh"], ["POST", "offline"], ["POST", "online"]]) {
      const response = await request(appBase, `/api/admin/license/${action}`, { token: vendor, method, ...(method === "POST" ? { body: {} } : {}) });
      check(response.status === 403, "Supplier could access isolated license management");
    }
    for (const value of protectedValues) check(!childOutput.includes(value), "Application output exposed protected verification material");
    pass("failed online renewal preserves valid state; settings/license responses and logs hide credentials; supplier writes denied");
  } catch (cause) {
    failure = new Error(`System/license verification failed at ${stage}${cause.safeDetail ? `: ${cause.message}` : " (transport/storage/process failure)"}`);
  } finally {
    const cleanupErrors = [];
    for (const session of [...sessions]) {
      try { await logout(session); } catch { cleanupErrors.push(session.base === liveBase ? "live session" : "isolated session"); }
    }
    try { await stopApplication(); } catch { cleanupErrors.push("isolated process"); }
    if (issuer) {
      issuer.closeAllConnections();
      await new Promise(resolve => issuer.close(resolve));
    }
    if (pool && ownedTable) {
      try {
        check(/^gateway_license_verify_[a-f0-9]{32}$/.test(table), "Unsafe cleanup table name");
        await pool.query(`DROP TABLE "${table}"`);
        const result = await pool.query("SELECT to_regclass($1) IS NULL AS removed", [table]);
        check(result.rows[0]?.removed === true, "Owned verification table was not removed");
      } catch { cleanupErrors.push("owned PostgreSQL table"); }
    }
    if (pool) { try { await pool.end(); } catch { cleanupErrors.push("PostgreSQL connection"); } }
    if (directory) { try { await rm(directory, { recursive: true, force: true }); } catch { cleanupErrors.push("temporary files"); } }
    if (cleanupErrors.length) {
      log(`FAIL cleanup: ${cleanupErrors.join(", ")}; run ${runId}`);
      failure ||= new Error("System/license verification cleanup failed");
    } else if (ownedTable) pass("only the owned PostgreSQL table, temporary fixture files/process and all verification sessions cleaned up");
  }
  if (failure) throw failure;
  pass(`system/license live verification (${runId}); production license was read only; temporary test issuer was not installed`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  verifySystemAndLicense().catch(error => { console.error(error.message); process.exitCode = 1; });
}
