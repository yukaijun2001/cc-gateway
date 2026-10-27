import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  SUPPLIED_CLAUDE_CODE_TLS_PROFILE,
  SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID,
  TlsProfileInputError,
  installSuppliedClaudeCodeTlsProfile,
  ja3ForProfile,
  tlsProfileInput,
  tlsProfileView,
} from "../../backend/tls-profiles.mjs";
import { TARGET_CC_DISGUISE_TEMPLATE } from "../../backend/target-catalog.mjs";
import { parseTlsProfileYaml, mergeTlsProfileYaml } from "../../public/assets/tls-profile-yaml.js";

const fixture = await readFile(new URL("../../fixtures/claude-code-2.1.280-tls-fingerprint.yaml", import.meta.url), "utf8");
assert.match(fixture, /ja3: "1523504b38f0fae0d881d4b6554aac1b"/);
assert.match(fixture, /ja3n: "e6759247183ca29ba372be81846a29b6"/);
assert.match(fixture, /ja4: "t13d1713h1_5b57614c22b0_92b258c289ac_6d6fc2fdd15f"/);
assert.equal(ja3ForProfile(SUPPLIED_CLAUDE_CODE_TLS_PROFILE), SUPPLIED_CLAUDE_CODE_TLS_PROFILE.ja3);
assert.deepEqual(SUPPLIED_CLAUDE_CODE_TLS_PROFILE.psk_modes, []);
assert.equal(SUPPLIED_CLAUDE_CODE_TLS_PROFILE.config_yaml, fixture);
const captureFields = parseTlsProfileYaml(fixture).fields;
for (const key of ["cipher_suites", "curves", "point_formats", "signature_algorithms", "alpn_protocols", "supported_versions", "key_share_groups", "extensions"]) {
  assert.deepEqual(captureFields[key], SUPPLIED_CLAUDE_CODE_TLS_PROFILE[key], `nested capture maps ${key} without losing ordering`);
}
assert.equal(mergeTlsProfileYaml(fixture, SUPPLIED_CLAUDE_CODE_TLS_PROFILE), fixture, "unchanged capture preserves exact text");
assert.throws(() => parseTlsProfileYaml("cipher_suites: [broken"), /YAML 格式错误/);
assert.throws(() => parseTlsProfileYaml("cipher_suites: [65536]"), /0–65535/);
assert.throws(() => parseTlsProfileYaml("cipher_suites: &cycle [*cycle]"), /循环引用/);
assert.deepEqual(parseTlsProfileYaml('name: Example\ncipher_suites: ["0x1301"]\n# extensions: [0, 43]\n').fields, { name: "Example", cipher_suites: [4865], extensions: [0, 43] });

const initialState = {
  tlsProfiles: [{ id: "previous-default", name: "Previous", is_default: true }],
  disguiseTemplates: [{ ...structuredClone(TARGET_CC_DISGUISE_TEMPLATE), tls_profile_id: null }],
};
const installed = installSuppliedClaudeCodeTlsProfile(initialState, {
  templateId: TARGET_CC_DISGUISE_TEMPLATE.id,
  timestamp: "2026-10-24T00:00:00.000Z",
});
assert.equal(installed.installed, true);
assert.equal(installed.bound, true);
assert.equal(initialState.tlsProfiles.find((row) => row.id === "previous-default").is_default, false);
assert.equal(initialState.tlsProfiles.find((row) => row.id === SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID).is_default, true);
assert.equal(initialState.disguiseTemplates[0].tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
initialState.disguiseTemplates[0].tls_profile_id = null;
initialState.tlsProfiles.find((row) => row.id === SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID).name = "Manual name";
const repeated = installSuppliedClaudeCodeTlsProfile(initialState, { templateId: TARGET_CC_DISGUISE_TEMPLATE.id });
assert.equal(repeated.installed, false);
assert.equal(repeated.bound, false);
assert.equal(initialState.disguiseTemplates[0].tls_profile_id, null);
assert.equal(repeated.profile.name, "Manual name");

const normalized = tlsProfileInput({
  name: " Example ",
  enable_grease: false,
  cipher_suites: [4865],
  curves: [29],
  point_formats: [0],
  signature_algorithms: [1027],
  alpn_protocols: ["http/1.1"],
  supported_versions: [772],
  key_share_groups: [29],
  psk_modes: [],
  extensions: [0, 43],
  is_default: false,
});
assert.equal(normalized.name, "Example");
assert.equal(normalized.ja3, ja3ForProfile(normalized));
assert.throws(() => tlsProfileInput({ name: "bad", cipher_suites: [65536] }), TlsProfileInputError);
assert.equal(tlsProfileView({ id: "p", ...normalized }, [{ tls_profile_id: "p" }]).ref_count, 1);

const root = await mkdtemp(path.join(tmpdir(), "tls-profiles-http-"));
const dataFile = path.join(root, "state.json");
const port = 41000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["server.mjs", "--host", "127.0.0.1", "--port", String(port)], {
  cwd: path.resolve(import.meta.dirname, "../.."),
  env: {
    ...process.env,
    NODE_ENV: "test",
    DATA_FILE: dataFile,
    ENABLE_DEVELOPMENT_ACCOUNTS: "true",
    HTTP_ACCESS_LOG: "false",
    OFFLINE_ADMIN_IDENTIFIER: "",
    OFFLINE_ADMIN_PASSWORD: "",
    OFFLINE_USER_IDENTIFIER: "",
    OFFLINE_USER_PASSWORD: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOutput = "";
child.stdout.on("data", (chunk) => { serverOutput += chunk; });
child.stderr.on("data", (chunk) => { serverOutput += chunk; });

async function request(route, { method = "GET", body, token } = {}) {
  const response = await fetch(`${base}/api${route}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (child.exitCode !== null) throw new Error(serverOutput);
    try {
      if ((await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(500) })).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  assert.equal(ready, true, serverOutput);

  const adminLogin = await request("/auth/admin-login", {
    method: "POST",
    body: { identifier: "admin@local.test", password: "LocalAdmin@2026" },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.accessToken;
  const vendorLogin = await request("/auth/admin-login", {
    method: "POST",
    body: { identifier: "vendor-admin@local.test", password: "LocalVendorAdmin@2026" },
  });
  assert.equal(vendorLogin.status, 200);

  const forbidden = await request("/admin/tls-profiles", { token: vendorLogin.body.accessToken });
  assert.equal(forbidden.status, 403);

  const list = await request("/admin/tls-profiles", { token: adminToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.profiles.length, 1);
  const supplied = list.body.profiles[0];
  assert.equal(supplied.id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
  assert.equal(supplied.is_default, true);
  assert.equal(supplied.is_builtin, false);
  assert.equal(supplied.ref_count, 1);
  assert.equal(supplied.ja3, SUPPLIED_CLAUDE_CODE_TLS_PROFILE.ja3);
  assert.deepEqual(supplied.cipher_suites, SUPPLIED_CLAUDE_CODE_TLS_PROFILE.cipher_suites);
  assert.equal(supplied.config_yaml, fixture);

  const editedYaml = fixture.replace("runtime: Bun 1.4.3", "runtime: Bun 1.4.4").replace('    - "http/1.1"', '    - "h2"') + "\n# edited YAML persists verbatim\n";
  const yamlUpdate = await request(`/admin/tls-profiles/${supplied.id}`, {
    method: "PATCH", token: adminToken, body: { config_yaml: editedYaml },
  });
  assert.equal(yamlUpdate.status, 200);
  assert.equal(yamlUpdate.body.config_yaml, editedYaml);
  assert.equal(yamlUpdate.body.client.runtime, "Bun 1.4.4");
  assert.deepEqual(yamlUpdate.body.alpn_protocols, ["h2"]);
  const yamlReload = await request(`/admin/tls-profiles/${supplied.id}`, { token: adminToken });
  assert.equal(yamlReload.body.config_yaml, editedYaml);
  const invalidYaml = await request(`/admin/tls-profiles/${supplied.id}`, {
    method: "PATCH", token: adminToken, body: { config_yaml: "cipher_suites: [broken" },
  });
  assert.equal(invalidYaml.status, 400);
  assert.equal(invalidYaml.body.error, "invalid_tls_profile");
  assert.equal((await request(`/admin/tls-profiles/${supplied.id}`, { token: adminToken })).body.config_yaml, editedYaml);

  const template = await request(`/admin/cc-disguise-templates/${TARGET_CC_DISGUISE_TEMPLATE.id}`, { token: adminToken });
  assert.equal(template.status, 200);
  assert.equal(template.body.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);

  const created = await request("/admin/tls-profiles", {
    method: "POST",
    token: adminToken,
    body: { ...normalized, name: "Secondary", is_default: true },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.is_default, false, "POST mirrors the captured two-request default flow");
  const secondaryId = created.body.id;
  const madeDefault = await request(`/admin/tls-profiles/${secondaryId}`, {
    method: "PATCH",
    token: adminToken,
    body: { is_default: true },
  });
  assert.equal(madeDefault.status, 200);
  assert.equal(madeDefault.body.is_default, true);
  const afterDefault = await request("/admin/tls-profiles", { token: adminToken });
  assert.deepEqual(afterDefault.body.profiles.filter((row) => row.is_default).map((row) => row.id), [secondaryId]);

  const bad = await request("/admin/tls-profiles", {
    method: "POST",
    token: adminToken,
    body: { name: "Bad", cipher_suites: "not-an-array" },
  });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, "invalid_tls_profile");

  const referencedDelete = await request(`/admin/tls-profiles/${SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(referencedDelete.status, 409);
  assert.equal(referencedDelete.body.error, "profile_in_use");
  assert.equal(referencedDelete.body.count, 1);

  const deleted = await request(`/admin/tls-profiles/${secondaryId}`, { method: "DELETE", token: adminToken });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.ok, true);

  const persisted = JSON.parse(await readFile(dataFile, "utf8"));
  assert.equal(persisted.tlsProfiles.find((row) => row.id === SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID)?.ja4, SUPPLIED_CLAUDE_CODE_TLS_PROFILE.ja4);
  assert.equal(persisted.tlsProfiles.find((row) => row.id === SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID)?.config_yaml, editedYaml);
  assert.equal(persisted.disguiseTemplates.find((row) => row.id === TARGET_CC_DISGUISE_TEMPLATE.id)?.tls_profile_id, SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => {
    if (child.exitCode !== null) return resolve();
    child.once("exit", resolve);
    setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 3000).unref();
  });
  await rm(root, { recursive: true, force: true });
}

console.log("tls-profiles: PASS");
