#!/usr/bin/env node
import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, rm, stat, utimes, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { JsonStore, StoreError } from "../../backend/store.mjs";
import { SCHEMA_VERSION, emptyState } from "../../backend/schema.mjs";

const roots = [];

async function freshFile(name) {
  const root = await mkdtemp(path.join(tmpdir(), `claude-store-${name}-`));
  roots.push(root);
  return path.join(root, "state.json");
}

function runWorker(file, prefix, count) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [new URL("../../backend/store-worker.mjs", import.meta.url).pathname, file, prefix, String(count)], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`store worker ${prefix} exited code=${code} signal=${signal}: ${stderr}`));
    });
  });
}

async function testMigration() {
  const file = await freshFile("migration");
  await writeFile(file, JSON.stringify({ users: [{ id: "legacy-user" }] }), "utf8");
  const store = await new JsonStore(file).init();
  const state = await store.read();
  assert.equal(state.schema_version, SCHEMA_VERSION);
  assert.equal(state.users[0].id, "legacy-user");
  assert.deepEqual(state.sessions, []);
  assert.equal(JSON.parse(await readFile(file, "utf8")).schema_version, SCHEMA_VERSION);
  assert.equal(JSON.parse(await readFile(file, "utf8")).settings.some((row) => row.key === "cny_to_usd_rate"), false);

  // A probe that PUT an empty JSON body used to persist `{}` for scalar
  // settings. Loading must repair those rows to the documented defaults and
  // write the repair back so /admin/system does not render an object child.
  const poisoned = await freshFile("settings-repair");
  const seeded = emptyState();
  seeded.settings.push({ id: "s-rate", key: "cny_to_usd_rate", value: {}, created_at: "2026-10-01T00:00:00.000Z", updated_at: "2026-10-01T00:00:00.000Z" });
  seeded.settings.push({ id: "s-prebill", key: "prebill_usd", value: [], created_at: "2026-10-01T00:00:00.000Z", updated_at: "2026-10-01T00:00:00.000Z" });
  seeded.settings.push({ id: "s-kafka", key: "monitoring_kafka_config", value: { enabled: true }, created_at: "2026-10-01T00:00:00.000Z", updated_at: "2026-10-01T00:00:00.000Z" });
  await writeFile(poisoned, JSON.stringify(seeded), "utf8");
  const repaired = await new JsonStore(poisoned).read();
  assert.equal(repaired.settings.find((row) => row.key === "cny_to_usd_rate").value, "1.0");
  assert.equal(repaired.settings.find((row) => row.key === "prebill_usd").value, "0.025");
  assert.deepEqual(repaired.settings.find((row) => row.key === "monitoring_kafka_config").value, { enabled: true });
  const persisted = JSON.parse(await readFile(poisoned, "utf8"));
  assert.equal(persisted.settings.find((row) => row.key === "cny_to_usd_rate").value, "1.0");
  assert.equal(persisted.settings.find((row) => row.key === "prebill_usd").value, "0.025");

  const future = await freshFile("future-schema");
  await writeFile(future, JSON.stringify({ schema_version: SCHEMA_VERSION + 1 }), "utf8");
  await writeFile(`${future}.bak`, JSON.stringify(emptyState()), "utf8");
  await assert.rejects(new JsonStore(future).init(), (error) => {
    assert.equal(error.code, "schema_too_new");
    assert.equal(error.details.found, SCHEMA_VERSION + 1);
    return true;
  });
}

async function testBackupAndRecovery() {
  const file = await freshFile("recovery");
  const store = await new JsonStore(file).init();
  await store.insert("settings", { id: "preserved", value: 1 });
  await store.insert("settings", { id: "newer", value: 2 });
  const backup = JSON.parse(await readFile(`${file}.bak`, "utf8"));
  assert.equal(backup.settings.some((item) => item.id === "preserved"), true);
  assert.equal(backup.settings.some((item) => item.id === "newer"), false);

  await writeFile(file, "{ broken json", "utf8");
  const recovered = await new JsonStore(file).init();
  assert.equal(recovered.recoveredFrom, `${file}.bak`);
  assert.equal((await recovered.get("settings", "preserved")).value, 1);
  assert.equal(JSON.parse(await readFile(file, "utf8")).settings.length, 1);

  await writeFile(file, "broken-primary", "utf8");
  await writeFile(`${file}.bak`, "broken-backup", "utf8");
  await assert.rejects(new JsonStore(file).init(), (error) => {
    assert.equal(error instanceof StoreError, true);
    assert.equal(error.code, "corrupt_store");
    assert.match(error.details.primary, /Unexpected token|not valid JSON/);
    assert.match(error.details.backup, /Unexpected token|not valid JSON/);
    return true;
  });
}

async function testConcurrentInstances() {
  const file = await freshFile("concurrency");
  const stores = await Promise.all(Array.from({ length: 5 }, () => new JsonStore(file).init()));
  await Promise.all(Array.from({ length: 100 }, (_, index) => {
    const store = stores[index % stores.length];
    return store.insert("settings", { id: `record-${index}`, value: index });
  }));
  const records = await new JsonStore(file).init().then((store) => store.collection("settings"));
  assert.equal(records.length, 100);
  assert.equal(new Set(records.map((record) => record.id)).size, 100);
  assert.deepEqual(records.map((record) => record.value).sort((a, b) => a - b), Array.from({ length: 100 }, (_, index) => index));
}

async function testConcurrentProcesses() {
  const file = await freshFile("process-concurrency");
  await new JsonStore(file).init();
  await Promise.all(Array.from({ length: 4 }, (_, index) => runWorker(file, `process-${index}`, 20)));
  const records = await new JsonStore(file).init().then((store) => store.collection("settings"));
  assert.equal(records.length, 80);
  assert.equal(new Set(records.map((record) => record.id)).size, 80);
}

async function testLockLifecycle() {
  const file = await freshFile("locks");
  const store = await new JsonStore(file, { lockTimeoutMs: 60, lockRetryMs: 5, staleLockMs: 60_000 }).init();
  await writeFile(`${file}.lock`, JSON.stringify({ pid: process.pid }), { mode: 0o600 });
  await assert.rejects(store.insert("settings", { id: "blocked" }), (error) => {
    assert.equal(error.code, "lock_timeout");
    return true;
  });

  const old = new Date(Date.now() - 120_000);
  await writeFile(`${file}.lock`, JSON.stringify({ pid: 999_999_999 }), { mode: 0o600 });
  await utimes(`${file}.lock`, old, old);
  const staleAware = new JsonStore(file, { staleLockMs: 100, lockTimeoutMs: 500, lockRetryMs: 5 });
  await staleAware.init();
  await staleAware.insert("settings", { id: "after-stale" });
  assert.equal((await staleAware.get("settings", "after-stale")).id, "after-stale");
  await assert.rejects(stat(`${file}.lock`), { code: "ENOENT" });
}

async function testFileMode() {
  const file = await freshFile("mode");
  await new JsonStore(file).init();
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  await chmod(file, 0o644);
  const store = await new JsonStore(file).init();
  await store.insert("settings", { id: "mode-reset" });
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  assert.equal((await stat(`${file}.bak`)).mode & 0o777, 0o600);
}

try {
  await testMigration();
  await testBackupAndRecovery();
  await testConcurrentInstances();
  await testConcurrentProcesses();
  await testLockLifecycle();
  await testFileMode();

  const smoke = emptyState();
  assert.equal(smoke.schema_version, SCHEMA_VERSION);
  console.log("backend store hardening: PASS");
} finally {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
}
