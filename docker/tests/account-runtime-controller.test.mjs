#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const idHash = "a".repeat(64);
const key = "test-runtime-controller-secret-is-long-enough-0123456789";

test("account runtime controller enforces auth and creates/manages only a fixed isolated worker", async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "account-runtime-controller-"));
  const socket = path.join(dir, "docker.sock");
  const containers = new Map();
  containers.set("d".repeat(64), { Id: "d".repeat(64), Name: "foreign-account", Config: { Labels: { "claude-gateway.managed": "true", "claude-gateway.namespace": "different-project", "claude-gateway.account": idHash, "claude-gateway.component": "account-inference-runtime" } }, State: { Status: "running", Running: true } });
  const observed = [];
  let port = 0;
  const api = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://docker");
    let body = "";
    for await (const chunk of req) body += chunk;
    observed.push({ method: req.method, path: url.pathname, query: url.search, body });
    const send = (status, value, headers = {}) => {
      const text = typeof value === "string" ? value : JSON.stringify(value);
      res.writeHead(status, { "content-type": typeof value === "string" ? "application/vnd.docker.raw-stream" : "application/json", ...headers, "content-length": Buffer.byteLength(text) });
      res.end(text);
    };
    if (url.pathname === "/containers/json") {
      return send(200, [...containers.values()].map(c => ({ Id: c.Id, Names: [`/${c.Name}`], State: c.State.Status, Labels: c.Config.Labels })));
    }
    if (url.pathname === "/containers/create") {
      const config = JSON.parse(body);
      const c = { Id: "c".repeat(64), Name: decodeURIComponent(url.searchParams.get("name")), Config: config, State: { Status: "created", Running: false, Pid: 0, ExitCode: 0, StartedAt: "0001-01-01T00:00:00Z", FinishedAt: "0001-01-01T00:00:00Z" }, NetworkSettings: { Networks: { "claude-test-runtime": { IPAddress: "172.30.0.2" } } } };
      containers.set(c.Id, c);
      return send(201, { Id: c.Id, Warnings: [] });
    }
    const match = /^\/containers\/([^/]+)(?:\/(.*))?$/.exec(url.pathname);
    if (!match) return send(404, { message: "not found" });
    const c = containers.get(match[1]);
    if (!c) return send(404, { message: "missing" });
    const action = match[2] || "";
    if (action === "json" && req.method === "GET") return send(200, c);
    if (action === "start" && req.method === "POST") { c.State = { ...c.State, Status: "running", Running: true, Pid: 55, StartedAt: new Date().toISOString() }; return send(204, ""); }
    // Exercise a full Engine shutdown grace period plus processing overhead:
    // the old 10s HTTP timeout incorrectly turned this successful restart 503.
    if (action === "restart" && req.method === "POST") { await new Promise(resolve => setTimeout(resolve, 10500)); c.State = { ...c.State, Status: "running", Running: true, Pid: 56, StartedAt: new Date().toISOString() }; return send(204, ""); }
    if (action === "stop" && req.method === "POST") { c.State = { ...c.State, Status: "exited", Running: false, Pid: 0 }; return send(204, ""); }
    if (action === "logs" && req.method === "GET") return send(200, "2026-10-26T00:00:00Z worker ready\n");
    if (!action && req.method === "DELETE") { containers.delete(c.Id); return send(204, ""); }
    return send(404, { message: "unsupported" });
  });
  await new Promise((resolve, reject) => { api.once("error", reject); api.listen(socket, resolve); });
  const child = spawn(process.execPath, [path.join(root, "docker/services/account-runtime-controller.mjs")], {
    cwd: root,
    env: { ...process.env, ACCOUNT_RUNTIME_CONTROLLER_HOST: "127.0.0.1", ACCOUNT_RUNTIME_CONTROLLER_PORT: "0", ACCOUNT_RUNTIME_CONTROL_TOKEN: key, ACCOUNT_RUNTIME_NETWORK: "claude-test-runtime", ACCOUNT_RUNTIME_IMAGE: "claude-gateway:local", DOCKER_SOCKET_PATH: socket },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", chunk => { stdout += chunk; }); child.stderr.on("data", chunk => { stderr += chunk; });
  try {
    // Server accepts port 0 but does not surface its selected port in logs; use a process-specific free port by restart with one found first.
    child.kill("SIGTERM");
    await new Promise(resolve => child.once("exit", resolve));
    const probe = http.createServer(); await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve)); port = probe.address().port; await new Promise(resolve => probe.close(resolve));
    const controller = spawn(process.execPath, [path.join(root, "docker/services/account-runtime-controller.mjs")], {
      cwd: root,
      env: { ...process.env, ACCOUNT_RUNTIME_CONTROLLER_HOST: "127.0.0.1", ACCOUNT_RUNTIME_CONTROLLER_PORT: String(port), ACCOUNT_RUNTIME_CONTROL_TOKEN: key, ACCOUNT_RUNTIME_NETWORK: "claude-test-runtime", ACCOUNT_RUNTIME_IMAGE: "claude-gateway:local", DOCKER_SOCKET_PATH: socket },
      stdio: ["ignore", "pipe", "pipe"],
    });
    controller.stdout.on("data", chunk => { stdout += chunk; }); controller.stderr.on("data", chunk => { stderr += chunk; });
    t.after(async () => { if (controller.exitCode === null) { controller.kill("SIGTERM"); await new Promise(resolve => controller.once("exit", resolve)); } });
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 50; i++) { try { if ((await fetch(`${base}/healthz`)).ok) { ready = true; break; } } catch {} await new Promise(resolve => setTimeout(resolve, 20)); }
    assert.equal(ready, true, stderr);
    const unauthorized = await fetch(`${base}/v1/accounts/${idHash}`);
    assert.equal(unauthorized.status, 401);
    const unknown = await fetch(`${base}/v1/exec`, { headers: { "x-account-runtime-control-token": key } });
    assert.equal(unknown.status, 404);

    const authHeaders = { "x-account-runtime-control-token": key };
    let state = await (await fetch(`${base}/v1/accounts/${idHash}/start`, { method: "POST", headers: authHeaders })).json();
    assert.equal(state.running, true);
    assert.equal(state.account_id_hash, idHash);
    const created = containers.get("c".repeat(64)).Config;
    assert.equal(created.Image, "claude-gateway:local");
    assert.equal(created.HostConfig.NetworkMode, "claude-test-runtime");
    assert.equal(created.HostConfig.Init, true);
    assert.deepEqual(created.HostConfig.Binds || [], []);
    assert.equal(created.HostConfig.Privileged, undefined);
    assert.equal(created.HostConfig.ReadonlyRootfs, true);
    assert.equal(created.Config, undefined);
    assert.equal(created.Labels["claude-gateway.account"], idHash);
    assert.equal(created.Labels["claude-gateway.namespace"], "claude-gateway");
    assert.equal(created.Env.some(v => /(?:OAUTH|ACCESS_TOKEN|REFRESH_TOKEN|AUTHORIZATION)/i.test(v)), false);
    assert.equal(created.Env.some(v => v.includes(key)), false);

    state = await (await fetch(`${base}/v1/accounts/${idHash}/restart`, { method: "POST", headers: authHeaders })).json();
    assert.equal(state.running, true);
    state = await (await fetch(`${base}/v1/accounts/${idHash}/stop`, { method: "POST", headers: authHeaders })).json();
    assert.equal(state.running, false);
    const logs = await (await fetch(`${base}/v1/accounts/${idHash}/logs`, { headers: authHeaders })).json();
    assert.equal(logs.entries.length, 1);
    state = await (await fetch(`${base}/v1/accounts/${idHash}/remove`, { method: "POST", headers: authHeaders })).json();
    assert.equal(state.state, "missing");
    assert.equal(containers.size, 1);
    assert.equal(containers.has("d".repeat(64)), true, "foreign namespace container must be preserved");
    assert.ok(observed.some(row => row.path === "/containers/create"));
    assert.equal(observed.some(row => row.path.includes("/exec") || row.path.includes("/archive") || row.path.includes("/volumes")), false);
  } finally {
    if (child.exitCode === null) child.kill("SIGKILL");
    await new Promise(resolve => api.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
