#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 33500 + Math.floor(Math.random() * 500);
const BASE = `http://${HOST}:${PORT}`;
const DATA_FILE = path.join(tmpdir(), `claude-gateway-security-${process.pid}-${Date.now()}.json`);
const child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs")], {
  cwd: APP_ROOT,
  env: {
    ...process.env,
    HOST,
    PORT: String(PORT),
    DATA_FILE,
    NODE_ENV: "test",
    HTTP_ACCESS_LOG: "true",
    CORS_ORIGINS: "https://console.example.test",
    COOKIE_SECURE: "true",
    LOGIN_RATE_MAX_FAILURES: "2",
    LOGIN_LOCK_MS: "2000",
    MAX_REQUEST_BODY_BYTES: "256",
    OFFLINE_ADMIN_IDENTIFIER: "wt000",
    OFFLINE_ADMIN_PASSWORD: "00000000",
    OFFLINE_ADMIN_ROLE: "admin",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let stderr = "";
let stdout = "";
child.stderr.on("data", (chunk) => { stderr += chunk; });
child.stdout.on("data", (chunk) => { stdout += chunk; });

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) break;
    try { if ((await fetch(`${BASE}/healthz`)).ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`security test server failed to start: ${stderr}`);
}

async function login(password, headers = {}) {
  return fetch(`${BASE}/api/auth/admin-login`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ identifier: "wt000", password }) });
}

try {
  await waitForServer();
  const health = await fetch(`${BASE}/healthz`, { headers: { "x-request-id": "security-test-request" } });
  assert.equal(health.headers.get("x-request-id"), "security-test-request");
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-frame-options"), "DENY");
  assert.match(health.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);

  const allowed = await fetch(`${BASE}/api/auth/methods`, { headers: { origin: "https://console.example.test" } });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://console.example.test");
  assert.equal(allowed.headers.get("access-control-allow-credentials"), "true");
  const denied = await fetch(`${BASE}/api/auth/methods`, { headers: { origin: "https://attacker.example" } });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("access-control-allow-origin"), null);

  const oversized = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: "wt000", password: "x".repeat(400) }) });
  assert.equal(oversized.status, 413);

  assert.equal((await login("wrong-one")).status, 401);
  const locked = await login("wrong-two");
  assert.equal(locked.status, 429);
  assert.ok(Number(locked.headers.get("retry-after")) >= 1);
  assert.equal((await login("00000000")).status, 429);

  await new Promise((resolve) => setTimeout(resolve, 2600));
  const success = await login("00000000");
  assert.equal(success.status, 200);
  const setCookie = success.headers.get("set-cookie") || "";
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /Max-Age=604800/i);
  assert.doesNotMatch(setCookie, /Domain=/i);

  const forgedRegistration = await fetch(`${BASE}/api/auth/complete-register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "f@e", username: "f", verifiedToken: "x" }),
  });
  assert.equal(forgedRegistration.status, 400);
  assert.equal((await forgedRegistration.json()).error, "invalid_verification_token");

  const email = `magic-${process.pid}@example.test`;
  const sent = await fetch(`${BASE}/api/auth/send-code`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  assert.equal(sent.status, 200);
  const verificationCode = String((await sent.json()).code);
  const verify = () => fetch(`${BASE}/api/auth/verify-code`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, code: verificationCode }),
  });
  const verified = await verify();
  assert.equal(verified.status, 200);
  const { verifiedToken } = await verified.json();
  assert.match(verifiedToken, /^verify_/);
  assert.equal((await verify()).status, 400);

  const mismatchedEmail = await fetch(`${BASE}/api/auth/complete-register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "o@e", username: "o", verifiedToken }),
  });
  assert.equal(mismatchedEmail.status, 400);
  assert.equal((await mismatchedEmail.json()).error, "invalid_verification_token");

  const magicRegistration = await fetch(`${BASE}/api/auth/complete-register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, username: "m", verifiedToken }),
  });
  assert.equal(magicRegistration.status, 201);
  const magicBody = await magicRegistration.json();
  assert.equal(magicBody.user.email_verified, true);

  const replayedToken = await fetch(`${BASE}/api/auth/complete-register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "r@e", username: "r", verifiedToken }),
  });
  assert.equal(replayedToken.status, 400);
  assert.equal((await replayedToken.json()).error, "invalid_verification_token");
  const accessRecords = stdout.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line));
  assert.ok(accessRecords.some((record) => record.event === "http_request" && record.request_id === "security-test-request" && record.status === 200));
  console.log("http security: PASS");
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  if (stderr) process.stderr.write(stderr);
  await rm(DATA_FILE, { force: true });
  await rm(`${DATA_FILE}.bak`, { force: true });
}
