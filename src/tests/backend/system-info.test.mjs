import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getSystemInfo } from "../../backend/system-info.mjs";

const revision = "a".repeat(40);
const runtime = { version: "v22.23.4", platform: "linux", arch: "arm64", uptime: () => 123.8 };
const base = {
  env: {}, packageMetadata: { version: "0.1.0" }, buildMetadata: {}, runtime,
  startedAt: "2026-10-26T01:00:00.000Z", containerDetected: false,
};

test("native runtime reports package/Node facts and leaves unavailable build/deployment metadata null", () => {
  assert.deepEqual(getSystemInfo(base), {
    deployment: "native", version: "0.1.0", commit: null, deployedAt: null,
    nodeVersion: "v22.23.4", uptimeSec: 123, startedAt: "2026-10-26T01:00:00.000Z",
    builtAt: null, platform: "linux", arch: "arm64",
  });
});

test("container deployment preserves distinct real build, deployment and startup timestamps", () => {
  const actual = getSystemInfo({
    ...base,
    env: { APP_DEPLOYMENT: "docker", APP_DEPLOYED_AT: "2026-10-26T00:30:00Z" },
    buildMetadata: { version: "0.1.0", commit: revision, builtAt: "2026-10-26T00:00:00Z" },
  });
  assert.equal(actual.deployment, "docker");
  assert.equal(actual.commit, revision);
  assert.equal(actual.builtAt, "2026-10-26T00:00:00.000Z");
  assert.equal(actual.deployedAt, "2026-10-26T00:30:00.000Z");
  assert.equal(actual.startedAt, "2026-10-26T01:00:00.000Z");
});

test("invalid revisions/dates and arbitrary environment strings never become displayed metadata", () => {
  const actual = getSystemInfo({
    ...base,
    env: { APP_DEPLOYMENT: "offline-secret-value", APP_COMMIT: "token-not-a-sha", APP_DEPLOYED_AT: "2026-02-30T00:00:00Z", DATABASE_URL: "secret-db" },
    buildMetadata: { version: "unknown", commit: "deadbeef", builtAt: "yesterday" },
  });
  assert.equal(actual.commit, null);
  assert.equal(actual.deployedAt, null);
  assert.equal(actual.builtAt, null);
  assert.equal(actual.deployment, "native");
  assert.ok(!JSON.stringify(actual).includes("secret"));
});

test("a valid immutable build revision survives an invalid runtime override", () => {
  assert.equal(getSystemInfo({ ...base, env: { APP_COMMIT: "not-a-revision" }, buildMetadata: { commit: revision } }).commit, revision);
  assert.equal(getSystemInfo({ ...base, env: { APP_COMMIT: "B".repeat(64) } }).commit, "b".repeat(64));
});

test("container autodetection and explicit deployment metadata have deterministic precedence", () => {
  assert.equal(getSystemInfo({ ...base, containerDetected: true }).deployment, "container");
  assert.equal(getSystemInfo({ ...base, containerDetected: true, env: { APP_DEPLOYMENT: "kubernetes" } }).deployment, "kubernetes");
  assert.equal(getSystemInfo({ ...base, env: { APP_DEPLOYMENT: " NATIVE " } }).deployment, "native");
});

test("uptime increases while startup and deployment timestamps remain fixed", () => {
  let uptime = 1.2;
  const settings = { ...base, runtime: { ...runtime, uptime: () => uptime } };
  const first = getSystemInfo(settings);
  uptime = 91.9;
  const second = getSystemInfo(settings);
  assert.equal(first.uptimeSec, 1);
  assert.equal(second.uptimeSec, 91);
  assert.equal(first.startedAt, second.startedAt);
  assert.equal(second.deployedAt, null, "startup time must not impersonate a deployment timestamp");
  assert.equal(Object.hasOwn(second, "workers"), false);
});

test("default helper uses actual package and current process information without side effects", async () => {
  const pkg = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
  const first = getSystemInfo();
  const second = getSystemInfo();
  assert.equal(first.version, pkg.version);
  assert.equal(first.nodeVersion, process.version);
  assert.equal(first.arch, process.arch);
  assert.equal(first.platform, process.platform);
  assert.ok(first.uptimeSec <= process.uptime());
  assert.equal(first.startedAt, second.startedAt);
  assert.ok(Date.parse(first.startedAt) <= Date.now());
});
