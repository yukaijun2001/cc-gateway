import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { defaultUser, emptyState } from "../../backend/schema.mjs";
import { hashPassword } from "../../backend/service.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 35000 + Math.floor(Math.random() * 1000);
const BASE = `http://${HOST}:${PORT}`;
const DIR = await mkdtemp(path.join(tmpdir(), "console-acl-audit-"));
const DATA_FILE = path.join(DIR, "state.json");
const PASSWORD = "Audit-Only-Password-2026";
const identities = [
  { key: "admin", id: "audit-admin", identifier: "audit-admin", role: "admin", vendor_role: null, loginKind: "admin" },
  { key: "vendor_admin", id: "audit-vendor-admin", identifier: "audit-vendor-admin", role: "vendor", vendor_role: "admin", loginKind: "admin" },
  { key: "vendor_standard", id: "audit-vendor-standard", identifier: "audit-vendor-standard", role: "vendor", vendor_role: "standard", parent_vendor_id: "audit-vendor-admin", loginKind: "admin" },
  { key: "account_viewer", id: "audit-account-viewer", identifier: "audit-account-viewer", role: "account_viewer", vendor_role: null, loginKind: "admin" },
  { key: "user", id: "audit-user", identifier: "audit-user", role: "user", vendor_role: null, loginKind: "user" },
];

const state = emptyState();
for (const identity of identities) {
  state.users.push(defaultUser({
    id: identity.id,
    username: identity.identifier,
    email: `${identity.identifier}@example.test`,
    role: identity.role,
    vendor_role: identity.vendor_role,
    parent_vendor_id: identity.parent_vendor_id ?? null,
    login_kinds: [identity.loginKind],
    password_hash: await hashPassword(PASSWORD, { allowShort: true }),
    status: "active",
    permissions: [],
  }));
}
state.vendors = identities.filter((identity) => identity.role === "vendor").map((identity) => ({
  id: identity.id,
  username: identity.identifier,
  email: `${identity.identifier}@example.test`,
  role: "vendor",
  vendor_role: identity.vendor_role,
  parent_vendor_id: identity.parent_vendor_id ?? null,
  status: "active",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}));
state.groups.push({ id: "audit-group", name: "Audit group", is_default: true, vendor_assignable: true });
await writeFile(DATA_FILE, JSON.stringify(state), { mode: 0o600 });

const child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs"), "--host", HOST, "--port", String(PORT)], {
  cwd: APP_ROOT,
  env: {
    ...process.env,
    HOST,
    PORT: String(PORT),
    DATA_FILE,
    NODE_ENV: "test",
    HTTP_ACCESS_LOG: "false",
    OFFLINE_ADMIN_IDENTIFIER: "",
    OFFLINE_ADMIN_PASSWORD: "",
    OFFLINE_USER_IDENTIFIER: "",
    OFFLINE_USER_PASSWORD: "",
    HOST_METRICS_ENABLED: "false",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
child.stdout.on("data", (chunk) => { output += chunk; });
child.stderr.on("data", (chunk) => { output += chunk; });

async function waitUntilReady() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (child.exitCode !== null) break;
    try { if ((await fetch(`${BASE}/healthz`)).status === 200) return; } catch {}
    await delay(50);
  }
  throw new Error(`audit server did not start: ${output.trim()}`);
}

async function request(pathname, { method = "GET", token, body } = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let parsed = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  return { status: response.status, body: parsed };
}

const results = {};
try {
  await waitUntilReady();
  for (const identity of identities) {
    const login = await request("/api/auth/admin-login", {
      method: "POST",
      body: { identifier: identity.identifier, password: PASSWORD },
    });
    const expectedLoginStatus = identity.loginKind === "admin" ? 200 : 401;
    assert.equal(login.status, expectedLoginStatus, `${identity.key} admin-login`);
    const actualLogin = identity.loginKind === "admin" ? login : await request("/api/auth/login", {
      method: "POST",
      body: { identifier: identity.identifier, password: PASSWORD },
    });
    assert.equal(actualLogin.status, 200, `${identity.key} login`);
    const token = actualLogin.body.accessToken;
    const me = await request("/api/auth/me", { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.role, identity.role);
    if (identity.vendor_role) assert.equal(me.body.vendor_role, identity.vendor_role);

    const probes = [
      ["GET", "/api/admin/oauth-accounts"],
      ["GET", "/api/admin/vendors"],
      ["GET", "/api/admin/users"],
      ["GET", "/api/admin/groups"],
      ["GET", "/api/admin/overview"],
      ["GET", "/api/admin/metrics"],
      ["GET", "/api/admin/vendor-usage"],
      ["GET", "/api/admin/plans"],
      ["GET", "/api/plans"],
      ["GET", "/api/me/billing"],
      ["GET", "/api/admin/invoices/model-pricing"],
      ["GET", "/api/admin/invoices/billing-evaluation-failures"],
      ["POST", "/api/admin/invoices/model-pricing/preview", { billing_expression: "v1:p*2+c*10", tokens: { p: 100000, c: 1000 } }],
      ["GET", "/api/admin/system/components"],
      ["GET", "/api/admin/host-metrics"],
      ["GET", "/api/admin/network-quality"],
      ["GET", "/api/admin/account-lifecycle?from=2026-10-17T00:00:00.000Z&to=2026-10-24T00:00:00.000Z"],
      ["GET", "/api/me/usage"],
      ["GET", "/api/me/logs"],
      ["GET", "/api/auth/features"],
      ["POST", "/api/admin/vendor-usage/queries", { since: "2026-10-01T00:00:00.000Z", until: "2026-10-23T00:00:00.000Z", granularity: "day" }],
      ["POST", "/api/admin/groups", { id: `audit-group-${identity.key}`, name: "Temporary audit group" }],
      ["POST", "/api/admin/cc-disguise-templates", { name: `Temporary audit ${identity.key}` }],
      ["POST", "/api/admin/vendors", { username: `audit-created-${identity.key}`, email: `created-${identity.key}@example.test`, password: PASSWORD }],
      ["POST", "/api/admin/plans", { name: "Temporary audit plan" }],
      ["POST", "/api/admin/campaigns", { name: "Temporary audit campaign" }],
    ];
    const identityResults = { login: actualLogin.status, me: me.status, role: me.body.role, vendor_role: me.body.vendor_role ?? null, endpoints: {} };
    for (const [method, pathname, body] of probes) {
      const response = await request(pathname, { method, token, body });
      const adminRead = method === "GET" && ["/api/admin/users", "/api/admin/plans", "/api/admin/invoices/model-pricing", "/api/admin/invoices/billing-evaluation-failures"].includes(pathname);
      if (adminRead || pathname === "/api/admin/invoices/model-pricing/preview") {
        assert.equal(response.status, identity.role === "admin" ? 200 : 403, `${identity.key}: ${method} ${pathname}`);
      }
      if (pathname.startsWith("/api/admin/system/") || pathname === "/api/admin/host-metrics" || pathname === "/api/admin/network-quality" || pathname.startsWith("/api/admin/account-lifecycle")) {
        assert.equal(response.status, identity.role === "admin" ? 200 : 403, `${identity.key}: ${method} ${pathname}`);
      }
      if (pathname === "/api/admin/invoices/model-pricing/preview" && identity.role === "admin") assert.deepEqual(response.body, { cost: 0.21, tier: null });
      if (pathname === "/api/admin/system/components" && identity.role === "admin") {
        assert.ok(Array.isArray(response.body.components));
        assert.ok(response.body.components.some((component) => component.key === "tls_profiles"));
        assert.equal(response.body.components.find((component) => component.key === "postgres").status, "not_configured");
      }
      if (pathname === "/api/admin/host-metrics" && identity.role === "admin") {
        assert.equal(response.body.current.host.available, false);
      }
      if (pathname === "/api/admin/account-lifecycle" && identity.role === "admin") {
        assert.ok(response.body.overall);
        assert.ok(Array.isArray(response.body.groups));
      }
      if (pathname === "/api/admin/vendor-usage/queries") {
        assert.equal(response.status, ["admin", "vendor"].includes(identity.role) ? 202 : 403, `${identity.key}: usage-query ACL`);
        if (response.status === 202) assert.equal(response.body.task.status, "queued");
      }
      identityResults.endpoints[`${method} ${pathname}`] = {
        status: response.status,
        error: response.body?.error ?? response.body?.code ?? null,
      };
      if (method === "POST" && pathname === "/api/admin/vendors" && response.status === 201) {
        identityResults.created_vendor_login = (await request("/api/auth/admin-login", {
          method: "POST",
          body: { identifier: response.body.username, password: PASSWORD },
        })).status;
      }
    }
    results[identity.key] = identityResults;
  }

  const permissionOnly = defaultUser({
    id: "audit-permission-only",
    username: "audit-permission-only",
    email: "audit-permission-only@example.test",
    role: "user",
    permissions: ["account_pool_view"],
    login_kinds: ["admin"],
    password_hash: await hashPassword(PASSWORD, { allowShort: true }),
  });
  const { JsonStore } = await import("../../backend/store.mjs");
  const store = new JsonStore(DATA_FILE);
  await store.init();
  await store.insert("users", permissionOnly);
  const permissionLogin = await request("/api/auth/admin-login", { method: "POST", body: { identifier: permissionOnly.username, password: PASSWORD } });
  assert.equal(permissionLogin.status, 200);
  const permissionToken = permissionLogin.body.accessToken;
  results.permission_only_observer = {
    role: permissionLogin.body.user.role,
    permissions: permissionLogin.body.user.permissions,
    endpoints: {},
  };
  for (const pathname of ["/api/admin/oauth-accounts", "/api/admin/groups"]) {
    const response = await request(pathname, { token: permissionToken });
    results.permission_only_observer.endpoints[`GET ${pathname}`] = { status: response.status, error: response.body?.error ?? null };
  }

  console.log(JSON.stringify(results, null, 2));
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  await rm(DIR, { recursive: true, force: true });
}
