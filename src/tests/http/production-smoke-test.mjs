#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 33000 + Math.floor(Math.random() * 1000);
const BASE = `http://${HOST}:${PORT}`;
const root = await mkdtemp(path.join(tmpdir(), "claude-gateway-production-smoke-"));
const dataFile = path.join(root, "state.json");
const env = {
  ...process.env,
  HOST,
  PORT: String(PORT),
  DATA_FILE: dataFile,
  NODE_ENV: "production",
  OFFLINE_ADMIN_IDENTIFIER: "wt000",
  OFFLINE_ADMIN_PASSWORD: "00000000",
  ALLOW_INSECURE_TEST_CREDENTIALS: "true",
  OFFLINE_ADMIN_ROLE: "admin",
};
let child;

async function waitReady() {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE}/readyz`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("server readiness timeout");
}

async function start() {
  child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs")], { cwd: APP_ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  await waitReady().catch((error) => { error.message += stderr ? `\n${stderr}` : ""; throw error; });
}

async function stop() {
  if (!child || child.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2_000);
    child.once("exit", () => { clearTimeout(timer); resolve(); });
    child.kill("SIGTERM");
  });
}

async function call(pathname, options = {}) {
  const response = await fetch(`${BASE}${pathname}`, { ...options, signal: AbortSignal.timeout(3_000) });
  const raw = await response.text();
  let body = raw;
  try { body = raw ? JSON.parse(raw) : null; } catch {}
  return { response, body };
}

try {
  await start();

  const health = await call("/healthz");
  assert.equal(health.response.status, 200);
  assert.deepEqual(health.body, { ok: true, status: "alive", mode: "offline-api" });
  assert.equal(JSON.stringify(health.body).includes(root), false);

  const ready = await call("/readyz");
  assert.equal(ready.response.status, 200);
  assert.deepEqual(ready.body, { ok: true, status: "ready", mode: "offline-api", persistent: true });
  assert.equal(JSON.stringify(ready.body).includes(root), false);

  for (const pathname of ["/healthz", "/readyz"]) {
    const unsupportedMethod = await call(pathname, { method: "POST" });
    assert.equal(unsupportedMethod.response.status, 405);
    assert.equal(unsupportedMethod.body.error, "method_not_allowed");
  }

  const rootResponse = await fetch(`${BASE}/`, { redirect: "manual" });
  assert.equal(rootResponse.status, 200);
  assert.match(rootResponse.headers.get("content-type"), /text\/html/);
  assert.match(await rootResponse.text(), /id="root"/);

  const login = await call("/api/auth/admin-login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: "wt000", password: "00000000" }),
  });
  assert.equal(login.response.status, 200);
  assert.match(login.body.accessToken, /^sess_/);
  const token = login.body.accessToken;

  const me = await call("/api/auth/me", { headers: { authorization: `Bearer ${token}` } });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.username, "wt000");

  const unknown = await call("/api/admin/definitely-not-a-route", { headers: { authorization: `Bearer ${token}` } });
  // Production entitlement enforcement precedes business-route dispatch. An
  // unlicensed production install must not reveal route behavior through an
  // alternate protected path; strict 404/405 semantics are covered in the
  // dedicated non-production HTTP routing suite.
  assert.equal(unknown.response.status, 402, `unlicensed production route returned ${unknown.response.status}`);
  assert.equal(unknown.body.error, "license_required");

  await stop();
  await start();
  const afterRestart = await call("/api/auth/me", { headers: { authorization: `Bearer ${token}` } });
  assert.equal(afterRestart.response.status, 200);
  assert.equal(afterRestart.body.username, "wt000");

  const persisted = JSON.parse(await readFile(dataFile, "utf8"));
  assert.equal(persisted.sessions.length, 1);
  assert.equal(persisted.sessions[0].token_hash.length, 64);
  assert.equal(JSON.stringify(persisted).includes(token), false);

  const logout = await call("/api/auth/logout", { method: "POST", headers: { authorization: `Bearer ${token}` } });
  assert.equal(logout.response.status, 200);
  const afterLogout = await call("/api/auth/me", { headers: { authorization: `Bearer ${token}` } });
  assert.equal(afterLogout.response.status, 401);

  await rm(dataFile, { force: true });
  await rm(`${dataFile}.bak`, { force: true });
  const degradedReady = await call("/readyz");
  assert.equal(degradedReady.response.status, 503);
  assert.deepEqual(degradedReady.body, { error: "not_ready", message: "Service is not ready" });

  console.log("production smoke: PASS (health compatibility, readiness, redirect, unlicensed business gate, persistent session, revocation, cleanup)");
} finally {
  await stop();
  await rm(root, { recursive: true, force: true });
  await assert.rejects(access(root), { code: "ENOENT" });
}
