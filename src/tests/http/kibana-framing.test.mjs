#!/usr/bin/env node
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const directory = await mkdtemp(path.join(tmpdir(), "kibana-framing-"));
const upstreamCsp = "script-src 'report-sample' 'self'; worker-src 'report-sample' 'self' blob:; style-src 'report-sample' 'self' 'unsafe-inline'; frame-ancestors 'none'";
const fixture = http.createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("x-frame-options", "DENY");
  if (!req.url.includes("fallback")) {
    res.setHeader("content-security-policy", upstreamCsp);
    res.setHeader("content-security-policy-report-only", "script-src 'self'; frame-ancestors 'none'");
  }
  res.end('<!doctype html><html><head><script src="/admin/kibana/bootstrap.js"></script></head><body>Kibana HTML fixture</body></html>');
});
fixture.listen(0, "127.0.0.1");
await once(fixture, "listening");
const port = 36000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [path.join(appRoot, "server.mjs")], {
  cwd: appRoot,
  env: {
    ...process.env, HOST: "127.0.0.1", PORT: String(port), NODE_ENV: "test",
    STORAGE_BACKEND: "json", DATA_FILE: path.join(directory, "state.json"),
    DATABASE_URL: "", REDIS_URL: "", HTTP_ACCESS_LOG: "false", HTTP_ACCESS_LOG_FILE: "",
    OFFLINE_ADMIN_IDENTIFIER: "kibana-framing-admin", OFFLINE_ADMIN_PASSWORD: "fixture-only-password", OFFLINE_ADMIN_ROLE: "admin",
    KIBANA_URL: `http://127.0.0.1:${fixture.address().port}`, KIBANA_BASE_PATH: "/admin/kibana", KIBANA_UPSTREAM_BASE_PATH: "/base",
    KIBANA_PROXY_URL: "", KIBANA_USERNAME: "", KIBANA_PASSWORD: "", KIBANA_API_KEY: "",
    OAUTH_TOKEN_ENCRYPTION_KEY: "kibana-framing-test-only-key", ENABLE_DEVELOPMENT_ACCOUNTS: "false",
  },
  stdio: ["ignore", "ignore", "pipe"],
});
let errors = "";
child.stderr.on("data", (chunk) => { errors += chunk; });
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode != null) break;
    try { if ((await fetch(`${base}/healthz`)).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, `Fixture gateway failed: ${errors}`);
  const login = await fetch(`${base}/api/auth/admin-login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: "kibana-framing-admin", password: "fixture-only-password" }),
  });
  assert.equal(login.status, 200);
  const headers = { authorization: `Bearer ${(await login.json()).accessToken}` };
  const html = await fetch(`${base}/admin/kibana/app/discover`, { headers });
  assert.equal(html.status, 200);
  assert.match(await html.text(), /Kibana HTML fixture/);
  assert.equal(html.headers.get("content-security-policy"), upstreamCsp.replace("frame-ancestors 'none'", "frame-ancestors 'self'"));
  assert.equal(html.headers.get("content-security-policy-report-only"), "script-src 'self'; frame-ancestors 'self'");
  assert.equal(html.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.doesNotMatch(html.headers.get("content-security-policy").match(/(?:^|;\s*)script-src[^;]*/)[0], /unsafe-inline|unsafe-eval/);

  const fallback = await fetch(`${base}/admin/kibana/fallback`, { headers });
  assert.equal(fallback.status, 200);
  const fallbackCsp = fallback.headers.get("content-security-policy");
  assert.match(fallbackCsp, /frame-ancestors 'self'/);
  assert.match(fallbackCsp, /style-src 'report-sample' 'self' 'unsafe-inline'/);
  assert.doesNotMatch(fallbackCsp.match(/(?:^|;\s*)script-src[^;]*/)[0], /unsafe-inline|unsafe-eval/);
  assert.equal(fallback.headers.get("x-frame-options"), "SAMEORIGIN");

  for (const route of ["/", "/healthz", "/admin/kibana/app/discover"]) {
    const ordinary = await fetch(`${base}${route}`);
    assert.equal(ordinary.status, route.startsWith("/admin/kibana") ? 401 : 200);
    assert.match(ordinary.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.equal(ordinary.headers.get("x-frame-options"), "DENY");
  }
  const logout = await fetch(`${base}/api/auth/logout`, { method: "POST", headers });
  assert.equal(logout.status, 200);
  console.log("Kibana iframe HTTP: PASS (upstream script CSP, scoped same-origin framing, strict fallback, anonymous/global DENY)");
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  fixture.closeAllConnections();
  await new Promise((resolve) => fixture.close(resolve));
  await rm(directory, { recursive: true, force: true });
}
