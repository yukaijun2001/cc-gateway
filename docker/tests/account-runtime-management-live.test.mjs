/** Opt-in management API → real Docker controller/worker → JsonStore test.
 * No production database, credentials, inference endpoint or proxy is used.
 * RUN_ACCOUNT_RUNTIME_DOCKER_TEST=1 node --test docker/tests/account-runtime-management-live.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JsonStore } from "../../src/backend/store.mjs";
import { handleExtendedAdminApi } from "../../src/backend/extended-api.mjs";
import { handleNewBuildApi } from "../../src/backend/new-build-api.mjs";
import { accountRuntimeIdentity, accountRuntimeRequest } from "../../src/backend/account-runtime-client.mjs";
import { ClaudeGateway, resetClaudeGatewayState } from "../../src/backend/claude-gateway.mjs";
import { sealSecret } from "../../src/backend/integrations.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

test("management API persists Native/archive/disable only after real isolated Docker cleanup", {
  skip: process.env.RUN_ACCOUNT_RUNTIME_DOCKER_TEST !== "1", timeout: 180000,
}, async () => {
  const ns = `gw-management-test-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const network = `${ns}-net`, image = `${ns}:test`, controller = `${ns}-controller`;
  const temporary = await mkdtemp(path.join(os.tmpdir(), "gateway-docker-management-"));
  const file = path.join(temporary, "state.json");
  const key = randomBytes(32).toString("hex");
  const changedEnv = ["ACCOUNT_RUNTIME_CONTROLLER_URL", "ACCOUNT_RUNTIME_CONTROL_TOKEN", "OAUTH_TOKEN_ENCRYPTION_KEY"];
  const previous = Object.fromEntries(changedEnv.map(name => [name, process.env[name]]));
  const docker = (...args) => execFileSync("docker", args, { cwd: root, encoding: "utf8", timeout: 60000, stdio: ["pipe", "pipe", "pipe"] }).trim();
  let built = false, networkCreated = false, controllerCreated = false;
  const cleanupErrors = [];
  try {
    await cp(path.join(root, "docker/services"), path.join(temporary, "services"), { recursive: true });
    await cp(path.join(root, "src/backend"), path.join(temporary, "backend"), { recursive: true });
    await writeFile(path.join(temporary, "Dockerfile"), "FROM claude-gateway:local\nCOPY services /app/docker-services\nCOPY backend /app/backend\n");
    docker("build", "-q", "-t", image, temporary); built = true;
    docker("network", "create", "--label", `gateway.management-test=${ns}`, network); networkCreated = true;
    docker("run", "-d", "--name", controller, "--user", "0:0", "--network", network, "--label", `gateway.management-test=${ns}`, "-p", "127.0.0.1::2376", "-v", "/var/run/docker.sock:/var/run/docker.sock:ro", "-e", `ACCOUNT_RUNTIME_CONTROL_TOKEN=${key}`, "-e", `ACCOUNT_RUNTIME_NAMESPACE=${ns}`, "-e", `ACCOUNT_RUNTIME_NETWORK=${network}`, "-e", `ACCOUNT_RUNTIME_IMAGE=${image}`, "-e", "CLAUDE_UPSTREAM_TRANSPORT=utls", "-e", "ANTHROPIC_MESSAGES_URL=https://never-contact.invalid/v1/messages", image, "node", "/app/docker-services/account-runtime-controller.mjs"); controllerCreated = true;
    const binding = JSON.parse(docker("inspect", controller))[0].NetworkSettings.Ports["2376/tcp"][0];
    const base = `http://127.0.0.1:${binding.HostPort}`;
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 100; attempt++) { if (await predicate()) return; await pause(100); }
      assert.fail(`Timed out waiting for ${label}`);
    };
    await waitFor(async () => { try { return (await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; } }, "controller readiness");
    process.env.ACCOUNT_RUNTIME_CONTROLLER_URL = base;
    process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN = key;
    process.env.OAUTH_TOKEN_ENCRYPTION_KEY = `fixture-only-${randomBytes(32).toString("hex")}`;
    const store = new JsonStore(file);
    await store.init();
    const gateway = new ClaudeGateway({ store, env: { CLAUDE_UPSTREAM_RETRIES: "0", ANTHROPIC_MESSAGES_URL: "https://never-contact.invalid/v1/messages" } });
    const admin = { id: "fixture-admin", role: "admin" };
    const json = (_res, status, body) => ({ status, body });
    const error = (_res, status, code, message) => ({ status, body: { error: code, message } });
    const context = (method, route, body, u) => ({ req: { method }, res: {}, url: new URL(`http://fixture/api/admin/${route}`), store, u, json, error, readJson: async () => body });
    const mutate = (method, route, body = {}, u = admin) => handleExtendedAdminApi(context(method, `oauth-accounts/${route}`, body, u));
    const consoleApi = (id, route = "sessions", method = "GET", u = admin) => handleNewBuildApi(context(method, `docker-console/${id}/${route}`, {}, u));
    const stored = async id => {
      const disk = JSON.parse(await readFile(file, "utf8")).oauthAccounts.find(row => row.id === id);
      const reopened = new JsonStore(file); await reopened.init();
      assert.deepEqual(await reopened.get("oauthAccounts", id), disk, "fresh store instance must observe committed on-disk state");
      assert.deepEqual(await store.get("oauthAccounts", id), disk, "current store and disk must agree");
      return disk;
    };
    const newAccount = async label => {
      const id = randomUUID();
      const row = { id, name: `fixture ${label}`, provider: "anthropic", auth_kind: "oauth", inference_backend: "docker", status: "active", group_id: id, access_token_enc: sealSecret(`fixture-only-oauth-${randomBytes(16).toString("hex")}`), created_at: new Date().toISOString() };
      await store.insert("oauthAccounts", row);
      assert.equal((await stored(id)).inference_backend, "docker");
      const restarted = await consoleApi(id, "container/restart", "POST");
      assert.equal(restarted.status, 200); assert.equal(restarted.body.running, true);
      let view;
      await waitFor(async () => { view = await consoleApi(id); return view.status === 200 && view.body.sessions[0]?.ready === true; }, "actual worker health through console API");
      const worker = JSON.parse(docker("inspect", view.body.container.container_name))[0];
      assert.equal(worker.State.Running, true); assert.equal(worker.State.Health.Status, "healthy");
      assert.equal(worker.Config.Labels["claude-gateway.namespace"], ns);
      const logs = await consoleApi(id, `logs/logs?session=account-${accountRuntimeIdentity(id).slice(0, 24)}`);
      assert.equal(logs.status, 200); assert.ok(logs.body.some(entry => entry.message.includes("Account runtime worker listening")));
      // Positive scheduler control: this exact encrypted fixture is selectable
      // while active; status changes are therefore the reason for exclusion.
      const selected = await gateway.selectAccount({ group_id: id });
      assert.equal(selected.account?.id, id); assert.ok(selected.leaseId);
      await gateway.releaseAccount(selected.account, selected.leaseId);
      assert.equal((await stored(id)).gateway_leases.length, 0);
      return row;
    };
    const ownedContainers = id => docker("ps", "-aq", "--filter", `label=claude-gateway.namespace=${ns}`, "--filter", `label=claude-gateway.account=${accountRuntimeIdentity(id)}`);

    const native = await newAccount("switch Native");
    const denied = await mutate("POST", `${native.id}/inference-backend`, { inference_backend: "native" }, { id: "fixture-viewer", role: "account_viewer" });
    assert.equal(denied.status, 403); assert.equal((await stored(native.id)).inference_backend, "docker");
    assert.ok(ownedContainers(native.id));
    const switched = await mutate("POST", `${native.id}/inference-backend`, { inference_backend: "native" });
    assert.equal(switched.status, 200); assert.equal((await stored(native.id)).inference_backend, "native");
    assert.equal(ownedContainers(native.id), "", "Native transition must remove the actual worker");
    assert.equal((await accountRuntimeRequest({ accountId: native.id })).state, "missing");
    assert.equal((await consoleApi(native.id)).status, 409);

    const archived = await newAccount("archive");
    assert.equal((await mutate("DELETE", archived.id)).status, 200);
    const archiveSaved = await stored(archived.id);
    assert.equal(archiveSaved.status, "archived"); assert.ok(archiveSaved.deleted_at);
    assert.equal(ownedContainers(archived.id), "", "archive must remove the actual worker");
    assert.equal((await consoleApi(archived.id)).status, 404);
    assert.equal((await gateway.selectAccount({ group_id: archived.id })).account, null);

    const disabled = await newAccount("disable");
    assert.equal((await mutate("PATCH", disabled.id, { status: "disabled" })).status, 200);
    assert.equal((await stored(disabled.id)).status, "disabled");
    const stopped = JSON.parse(docker("inspect", ownedContainers(disabled.id)))[0];
    assert.equal(stopped.State.Running, false); assert.equal(stopped.State.Status, "exited");
    assert.equal((await consoleApi(disabled.id)).body.sessions.length, 0);
    assert.equal((await gateway.accounts()).some(row => row.id === disabled.id), false);
    for (let attempt = 0; attempt < 3; attempt++) {
      const selected = await gateway.selectAccount({ group_id: disabled.id });
      assert.equal(selected.account, null); assert.equal(selected.reason, "no_usable_account");
    }
    assert.equal((await stored(disabled.id)).gateway_leases.length, 0);
    assert.equal(JSON.parse(docker("inspect", stopped.Id))[0].State.Running, false, "scheduler must not restart disabled worker");

    // A real unavailable controller must not commit a false-success transition.
    const failure = await newAccount("controller unavailable");
    const beforeFailure = await stored(failure.id);
    docker("stop", "--time", "1", controller);
    for (const [method, route, body] of [["POST", `${failure.id}/inference-backend`, { inference_backend: "native" }], ["DELETE", failure.id, {}]]) {
      const rejected = await mutate(method, route, body);
      assert.equal(rejected.status, 503); assert.equal(rejected.body.error, "account_runtime_transition_failed");
      assert.deepEqual(await stored(failure.id), beforeFailure, "failed controller cleanup must retain all stored account fields");
      assert.equal(JSON.parse(docker("inspect", ownedContainers(failure.id)))[0].State.Running, true);
    }
    console.log("Verified real management handlers + JsonStore disk/reopen + isolated Docker: restart/healthy sessions/real logs, viewer denied, Native removes worker, archive removes worker, disabled stops worker and scheduler rejects it, unreachable controller preserves account data. No browser UI or production inference claimed.");
  } finally {
    resetClaudeGatewayState();
    for (const name of changedEnv) previous[name] === undefined ? delete process.env[name] : process.env[name] = previous[name];
    const cleanup = (label, action) => { try { action(); } catch (cause) { cleanupErrors.push(`${label}: ${cause.message}`); } };
    if (controllerCreated) cleanup("controller", () => docker("rm", "-f", controller));
    cleanup("workers", () => { const ids = docker("ps", "-aq", "--filter", `label=claude-gateway.namespace=${ns}`); if (ids) docker("rm", "-f", ...ids.split("\n")); });
    if (networkCreated) cleanup("network", () => docker("network", "rm", network));
    if (built) cleanup("image", () => docker("image", "rm", image));
    await rm(temporary, { recursive: true, force: true });
    assert.deepEqual(cleanupErrors, [], "isolated lifecycle test resources must be removed");
    assert.equal(docker("ps", "-aq", "--filter", `label=claude-gateway.namespace=${ns}`), "");
    assert.equal(docker("ps", "-aq", "--filter", `label=gateway.management-test=${ns}`), "");
    assert.equal(docker("network", "ls", "-q", "--filter", `label=gateway.management-test=${ns}`), "");
    assert.equal(docker("image", "ls", "-q", image), "");
  }
});
