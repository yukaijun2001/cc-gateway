/** Opt-in production-image/real-PostgreSQL test. Only disposable resources are
 * touched. Signing keys and issuer credentials are fixtures, never production
 * license material. Requires Docker; no host PostgreSQL or secret mounts. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

test("Docker license configuration survives restart/recreation with PostgreSQL and retained encryption key", {
  skip: process.env.RUN_LICENSE_CONFIG_DOCKER_TEST !== "1", timeout: 240000,
}, async () => {
  const id = `gw-license-${randomUUID().slice(0, 12)}`;
  const names = { app: `${id}-app`, issuer: `${id}-issuer`, db: `${id}-db`, network: `${id}-net`, volume: `${id}-pg`, secrets: `${id}-secrets` };
  const image = process.env.LICENSE_TEST_IMAGE || "claude-gateway:local";
  const pgImage = process.env.LICENSE_TEST_POSTGRES_IMAGE || "postgres:16-alpine";
  const dbPassword = randomBytes(24).toString("hex"), encryptionKey = randomBytes(32).toString("hex");
  const apiKey = randomBytes(24).toString("hex"), controlKey = randomBytes(24).toString("hex"), renewal = randomBytes(24).toString("hex");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const licenseId = randomUUID();
  let instanceId = "";
  const token = overrides => {
    const now = Math.floor(Date.now() / 1000);
    const payload = { iss: id, aud: "docker-license-fixture", sub: "fixture-only", application_id: "claude-gateway", instance_id: instanceId, jti: licenseId,
      iat: now - 10, nbf: now - 10, exp: now + 3600, limits: { users: 10, accounts: 10 }, ...overrides };
    const encoded = [ { alg: "RS256", typ: "JWT" }, payload ].map(value => Buffer.from(JSON.stringify(value)).toString("base64url")).join(".");
    return `${encoded}.${sign("RSA-SHA256", Buffer.from(encoded), privateKey).toString("base64url")}`;
  };
  let signed = "";
  // Never echo Docker stderr/arguments: they can contain fixture credentials.
  function docker(...args) {
    try { return execFileSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60000 }).trim(); }
    catch { throw Error(`Docker ${args[0]} operation failed during license fixture test`); }
  }
  const inspect = name => JSON.parse(docker("inspect", name))[0];
  const owned = new Set(); let network = false, volume = false, secrets = false, base, auth;
  const envArgs = values => Object.entries(values).flatMap(([key, value]) => ["-e", `${key}=${value}`]);
  async function request(route, method = "GET", body, token = auth) {
    const response = await fetch(`${base}${route}`, { method, redirect: "manual", signal: AbortSignal.timeout(10000),
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = await response.json();
    const raw = JSON.stringify(data);
    for (const secret of [apiKey, controlKey, renewal, signed, encryptionKey].filter(Boolean)) assert.equal(raw.includes(secret), false, "response exposed fixture credential");
    return { status: response.status, data };
  }
  async function ready() {
    // Docker may reallocate a dynamic published host port on restart.
    base = `http://127.0.0.1:${inspect(names.app).NetworkSettings.Ports["3000/tcp"][0].HostPort}`;
    for (let n = 0; n < 240; n++) {
      try { if ((await fetch(`${base}/readyz`, { signal: AbortSignal.timeout(500) })).ok) return; } catch {}
      await delay(100);
    }
    const state = inspect(names.app).State;
    throw Error(`Disposable Docker application did not become ready (running=${state.Running}, health=${state.Health?.Status || "unknown"})`);
  }
  async function login() {
    const result = await request("/api/auth/admin-login", "POST", { identifier: "admin@local.test", password: "LocalAdmin@2026" }, "");
    assert.equal(result.status, 200); assert.ok(result.data.accessToken); auth = result.data.accessToken;
  }
  async function start(key = encryptionKey) {
    const env = {
      NODE_ENV: "production", APP_DEPLOYMENT: "docker", APP_DEPLOYED_AT: "2026-10-26T00:00:00Z",
      HOST: "0.0.0.0", PORT: "3000", STORAGE_BACKEND: "postgres", POSTGRES_HOST: names.db,
      POSTGRES_DB: "license_fixture", POSTGRES_USER: "license_fixture", POSTGRES_PASSWORD: dbPassword,
      POSTGRES_POOL_MAX: "2", OAUTH_TOKEN_ENCRYPTION_KEY_FILE: `/fixture-secrets/${key === encryptionKey ? "original" : "different"}`,
      LICENSE_PUBLIC_KEY_FILE: "/fixture-secrets/license-public.pem", LICENSE_API_KEY_FILE: "/fixture-secrets/license-api-key",
      LICENSE_ISSUER: id, LICENSE_AUDIENCE: "docker-license-fixture", LICENSE_SERVER_URL: `http://${names.issuer}:8787/license`, LICENSE_TIMEOUT_MS: "2000", LICENSE_CLOCK_SKEW_SEC: "0", COOKIE_SECURE: "false",
      ENABLE_DEVELOPMENT_ACCOUNTS: "true", ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION: "true",
      LOCAL_AUTH_METHODS: "password_login", KAFKA_ENABLED: "false", ALERT_EVALUATION_ENABLED: "false",
      DOCKER_METRICS_ENABLED: "false", HTTP_ACCESS_LOG: "false",
    };
    docker("run", "-d", "--name", names.app, "--label", `gateway.license-test=${id}`, "--network", names.network,
      "-p", "127.0.0.1::3000", "-v", `${names.secrets}:/fixture-secrets:ro`, ...envArgs(env), image);
    owned.add(names.app);
    base = `http://127.0.0.1:${inspect(names.app).NetworkSettings.Ports["3000/tcp"][0].HostPort}`;
    await ready(); await login();
  }
  async function recreate(key) {
    const before = inspect(names.app).Id;
    docker("rm", "-f", names.app); owned.delete(names.app);
    await start(key); assert.notEqual(inspect(names.app).Id, before);
  }
  async function postgresReady() {
    for (let n = 0; n < 160; n++) {
      try { docker("exec", names.db, "pg_isready", "-U", "license_fixture", "-d", "license_fixture"); return; } catch {}
      await delay(250);
    }
    throw Error("Disposable PostgreSQL did not become ready");
  }
  const state = () => JSON.parse(docker("exec", names.db, "psql", "-U", "license_fixture", "-d", "license_fixture", "-Atc", "SELECT state FROM backend_state WHERE id=1"));
  try {
    docker("image", "inspect", image); docker("image", "inspect", pgImage);
    docker("network", "create", "--label", `gateway.license-test=${id}`, names.network); network = true;
    docker("volume", "create", "--label", `gateway.license-test=${id}`, names.volume); volume = true;
    docker("volume", "create", "--label", `gateway.license-test=${id}`, names.secrets); secrets = true;
    docker("run", "--rm", "--user", "0:0", "-v", `${names.secrets}:/fixture-secrets`, ...envArgs({ FIXTURE_KEY: encryptionKey, FIXTURE_PUBLIC_KEY: publicPem, FIXTURE_API_KEY: apiKey }), image,
      "node", "-e", "const fs=require('fs');fs.writeFileSync('/fixture-secrets/original',process.env.FIXTURE_KEY,{mode:0o444});fs.writeFileSync('/fixture-secrets/different','different-fixture-key',{mode:0o444});fs.writeFileSync('/fixture-secrets/license-public.pem',process.env.FIXTURE_PUBLIC_KEY,{mode:0o444});fs.writeFileSync('/fixture-secrets/license-api-key',process.env.FIXTURE_API_KEY,{mode:0o444});");
    docker("run", "-d", "--name", names.db, "--label", `gateway.license-test=${id}`, "--network", names.network,
      "-v", `${names.volume}:/var/lib/postgresql/data`, ...envArgs({ POSTGRES_USER: "license_fixture", POSTGRES_DB: "license_fixture", POSTGRES_PASSWORD: dbPassword }), pgImage);
    owned.add(names.db);
    await postgresReady();
    const issuerScript = `const http=require('http');let activate=0,refresh=0,license='',licenseId='',expiresAt=null,state='active';http.createServer(async(q,s)=>{const reply=(code,v)=>{s.writeHead(code,{'content-type':'application/json'});s.end(JSON.stringify(v));};let raw='';for await(const c of q)raw+=c;let b={};try{b=raw?JSON.parse(raw):{}}catch{return reply(400,{})}if(q.url==='/stats')return reply(200,{activate,refresh});if(q.url==='/fixture/configure'&&q.method==='POST'&&q.headers.authorization==='Bearer '+process.env.CONTROL_KEY){license=b.license;licenseId=b.license_id;expiresAt=b.expires_at;state='active';return reply(200,{ok:!!license})}if(q.url==='/fixture/state'&&q.method==='POST'&&q.headers.authorization==='Bearer '+process.env.CONTROL_KEY&&['active','revoked'].includes(b.state)){state=b.state;return reply(200,{ok:true})}if(q.method!=='POST'||q.headers.authorization!=='Bearer '+process.env.API_KEY)return reply(401,{});if(q.url==='/license/status'){if(b.jti!==licenseId)return reply(200,{active:false,status:'not_found',license_id:null,expires_at:null});return reply(200,{active:state==='active',status:state,license_id:licenseId,expires_at:expiresAt})}if(q.url!=='/license')return reply(404,{});if(b.authorization_code==='fixture-activation')activate++;else if(b.refresh_token===process.env.RENEWAL)refresh++;else return reply(400,{});reply(200,{license,refresh_token:process.env.RENEWAL});}).listen(8787,'0.0.0.0');`;
    docker("run", "-d", "--name", names.issuer, "--label", `gateway.license-test=${id}`, "--network", names.network,
      ...envArgs({ API_KEY: apiKey, CONTROL_KEY: controlKey, RENEWAL: renewal }), image, "node", "-e", issuerScript);
    owned.add(names.issuer);
    await start();
    const issuerControl = (action, value = {}) => {
      const script = `const b=JSON.parse(process.argv[1]);fetch('http://127.0.0.1:8787/fixture/'+b.action,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+process.argv[2]},body:JSON.stringify(b.value)}).then(async r=>{const x=await r.json();if(!r.ok||x.ok!==true)process.exit(1);console.log(JSON.stringify(x))}).catch(()=>process.exit(1))`;
      JSON.parse(docker("exec", names.issuer, "node", "-e", script, JSON.stringify({ action, value }), controlKey));
    };
    async function restartApp() {
      docker("restart", names.app);
      await ready();
      await login();
    }
    let result = await request("/api/admin/license/config");
    assert.equal(result.status, 200); assert.equal(result.data.source, "environment"); assert.equal(result.data.verifier_configured, true); assert.equal(result.data.locked, true);
    result = await request("/api/admin/license/status"); assert.equal(result.data.ok, false); assert.equal(result.data.status, "not_configured");
    instanceId = result.data.instanceId;
    assert.match(instanceId, /^[0-9a-f-]{36}$/i);
    signed = token({ instance_id: instanceId });
    const expiresAt = new Date((Math.floor(Date.now() / 1000) + 3600) * 1000).toISOString();
    issuerControl("configure", { license: signed, license_id: licenseId, expires_at: expiresAt });
    result = await request("/api/admin/license/config", "PUT", { public_key: "customer-controlled-key", issuer: "attacker", audience: "attacker", server_url: "http://attacker.invalid/", api_key: "attacker" });
    assert.equal(result.status, 403); assert.equal(result.data.error, "license_config_locked");
    result = await request("/api/admin/license/config", "PATCH", { issuer: "attacker" });
    assert.equal(result.status, 403); assert.equal(result.data.error, "license_config_locked");
    const lockedConfig = (await request("/api/admin/license/config")).data;
    assert.equal(lockedConfig.source, "environment"); assert.equal(lockedConfig.public_key, publicPem); assert.equal(lockedConfig.issuer, id);
    assert.equal(lockedConfig.server_url, `http://${names.issuer}:8787/license`); assert.equal(lockedConfig.api_key_configured, true);
    assert.equal(state().settings.some(row => row.key === "monitoring_license_config"), false, "production trust roots must not be saved in customer database");
    result = await request("/api/admin/accounts");
    assert.equal(result.status, 402); assert.equal(result.data.error, "license_required", "unlicensed production business APIs must be gated");
    console.log("PASS production verifier, issuer, status URL and API credential are environment-locked; unlicensed APIs gated");
    result = await request("/api/admin/license/offline", "POST", { license_code: signed });
    assert.equal(result.status, 200); assert.equal(result.data.ok, false); assert.equal(result.data.code, "license_online_required");
    assert.equal(state().settings.some(row => row.key === "monitoring_license"), false, "production must reject offline imports");
    result = await request("/api/admin/license/online", "POST", { authorization_code: "fixture-activation" });
    assert.equal(result.data.ok, true); assert.equal(result.data.status, "active");
    assert.equal(result.data.instanceId, instanceId); assert.equal(result.data.lease.instance_id, instanceId);
    assert.equal(result.data.enforcement, "enforced");
    assert.equal((await request("/api/admin/accounts")).status, 200, "instance-bound activation must unlock business APIs");
    issuerControl("state", { state: "revoked" });
    await restartApp(); // a new store/process intentionally starts with an empty revocation cache
    result = await request("/api/admin/license/status");
    assert.equal(result.data.ok, false); assert.equal(result.data.status, "revoked"); assert.equal(result.data.code, "license_revoked");
    assert.equal((await request("/api/admin/accounts")).status, 402, "issuer revocation must block protected business APIs");
    issuerControl("state", { state: "active" });
    await restartApp();
    assert.equal((await request("/api/admin/license/status")).data.ok, true, "restoring issuer state should restore valid signed license access");
    console.log("PASS issuer-authoritative active/revoked status, 402 business API gate and recovery after issuer reactivation");
    result = await request("/api/admin/license/refresh", "POST", {}); assert.equal(result.data.ok, true);
    const license = state().settings.find(row => row.key === "monitoring_license");
    assert.ok(license.value.refresh_token_enc); assert.equal(JSON.stringify(license).includes(renewal), false);
    const issuerStats = JSON.parse(docker("exec", names.issuer, "node", "-e", "fetch('http://127.0.0.1:8787/stats').then(r=>r.text()).then(console.log)"));
    assert.equal(issuerStats.activate, 1); assert.equal(issuerStats.refresh, 1);
    console.log("PASS real container-to-container activation/renewal with cryptographically verified fixture responses");
    const oldStart = (await request("/api/admin/system/info")).data.startedAt;
    await restartApp();
    assert.equal((await request("/api/admin/license/status")).data.ok, true);
    assert.notEqual((await request("/api/admin/system/info")).data.startedAt, oldStart);
    await recreate();
    kafka = await request("/api/admin/log-export/kafka");
    assert.equal(kafka.data.encryption_ready, true); assert.equal(kafka.data.sasl.password_configured, true); assert.equal(kafka.data.sasl.credentials_readable, true);
    result = await request("/api/admin/license/config"); assert.deepEqual(result.data, lockedConfig);
    result = await request("/api/admin/license/status"); assert.equal(result.data.ok, true); assert.equal(result.data.enforcement, "enforced"); assert.equal(result.data.instanceId, instanceId);
    assert.equal((await request("/api/admin/license/refresh", "POST", {})).data.ok, true);
    docker("restart", names.db); await postgresReady(); await recreate();
    assert.equal((await request("/api/admin/license/status")).data.ok, true);
    console.log("PASS app restart, new container ID, PostgreSQL restart and signed status/renewal retention");
    await recreate(randomBytes(32).toString("hex"));
    result = await request("/api/admin/license/config"); assert.equal(result.data.credentials_readable, true);
    result = await request("/api/admin/license/config", "PATCH", { issuer: id }); assert.equal(result.status, 403);
    result = await request("/api/admin/license/refresh", "POST", {}); assert.equal(result.data.ok, false); assert.equal(result.data.code, "license_credentials_unreadable");
    await recreate();
    assert.equal((await request("/api/admin/license/config")).data.credentials_readable, true);
    assert.equal((await request("/api/admin/license/refresh", "POST", {})).data.ok, true);
    console.log("PASS lost encryption key is visible/non-destructive; restoring retained key recovers renewal");
    result = await request("/api/admin/license/offline", "POST", { signed_license: token({ instance_id: instanceId, exp: Math.floor(Date.now() / 1000) - 600 }) });
    assert.equal(result.data.ok, false); assert.equal(result.data.code, "license_online_required");
    assert.equal((await request("/api/admin/license/status")).data.ok, true, "rejected activation preserves existing signed license");
    const settings = await request("/api/admin/settings");
    assert.equal(JSON.stringify(settings.data).includes("api_key_enc"), false);
    assert.equal((await request("/api/admin/settings/monitoring_license_config", "PUT", { value: { api_key: "invalid" } })).status, 400);
    const info = (await request("/api/admin/system/info")).data;
    assert.equal(info.deployment, "docker"); assert.equal(info.platform, "linux"); assert.ok(info.builtAt); assert.ok(info.startedAt);
    console.log("PASS invalid-license preservation, settings bypass rejection and Linux image runtime metadata");
  } finally {
    const failures = [];
    for (const name of [...owned].reverse()) { try { docker("rm", "-f", name); } catch { failures.push(name); } }
    if (network) { try { docker("network", "rm", names.network); } catch { failures.push(names.network); } }
    if (volume) { try { docker("volume", "rm", names.volume); } catch { failures.push(names.volume); } }
    if (secrets) { try { docker("volume", "rm", names.secrets); } catch { failures.push(names.secrets); } }
    assert.deepEqual(failures, [], "disposable license fixture cleanup failed");
    console.log("PASS owned containers/network/PostgreSQL test volume removed; existing deployment untouched");
  }
});
