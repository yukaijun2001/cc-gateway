import test from "node:test";
import assert from "node:assert/strict";
const { cacheMonitorView, networkMonitorView } = await import("../../server/compat/backend/system-monitor.mjs");

const base = Date.UTC(2026, 9, 1, 12, 0, 0);
const row = (minutes, extra = {}) => ({
  id: `log-${minutes}`,
  created_at: new Date(base + minutes * 60_000).toISOString(),
  client_id: "client-1",
  oauth_account_id: "account-1",
  request_model: "claude-sonnet",
  input_tokens: 10,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 100,
  cache_creation_1h_input_tokens: 50,
  spend_usd: 0.02,
  ...extra,
});

test("cache buckets requests by gap inside the same outbound session", () => {
  const view = cacheMonitorView([row(0), row(1), row(8), row(45)], { hours: 3, now: base + 60 * 60_000, clients: [{ id: "client-1", name: "CLI" }], accounts: [{ id: "account-1", name: "acct" }] });
  assert.equal(view.hours, 3);
  assert.deepEqual(view.buckets.map((item) => item.bucket), ["first", "lt5m", "5-10m", "10-30m", "30-60m", "gt60m"]);
  const counts = Object.fromEntries(view.buckets.map((item) => [item.bucket, item.requests]));
  assert.deepEqual(counts, { first: 1, lt5m: 1, "5-10m": 1, "10-30m": 0, "30-60m": 1, gt60m: 0 });
  const first = view.buckets.find((item) => item.bucket === "first");
  assert.equal(first.fullMisses, 1);
  assert.equal(first.fullMissRate, 1);
  assert.equal(first.write1hShare, 0.5);
});

test("stale misses drive the waste counters and the per-client leaderboard", () => {
  const view = cacheMonitorView([row(0), row(8, { spend_usd: 0.5, cache_creation_input_tokens: 400 })], { hours: 3, now: base + 60 * 60_000 });
  assert.equal(view.waste.staleMissRequests, 1);
  assert.equal(view.waste.staleMissWriteTokens, 400);
  assert.equal(view.waste.staleMissCost, 0.5);
  assert.equal(view.waste.totalWriteTokens, 500);
  assert.equal(view.topClients[0].staleMissRequests, 1);
  assert.equal(view.topAccounts[0].staleMissRequests, 1);
});

test("a cache hit is not counted as a full miss", () => {
  const view = cacheMonitorView([row(0, { cache_read_input_tokens: 80, cache_creation_input_tokens: 0 })], { hours: 3, now: base + 60 * 60_000 });
  assert.equal(view.buckets[0].fullMisses, 0);
  assert.equal(view.waste.staleMissRequests, 0);
  assert.equal(view.buckets[0].readPct, 80 / 90);
});

test("network monitor stays disabled unless SYSTEM_MONITOR_ENABLED=true", () => {
  const disabled = networkMonitorView({});
  assert.equal(disabled.enabled, false);
  assert.equal(new Date(disabled.generated_at).toISOString(), disabled.generated_at);
  const enabled = networkMonitorView({ SYSTEM_MONITOR_ENABLED: "true", SYSTEM_MONITOR_CLIENT_PORTS: "8787, 8788", SYSTEM_MONITOR_PROBE_URL: "https://example.test/" });
  assert.equal(enabled.enabled, true);
  assert.deepEqual(enabled.clientPorts, ["8787", "8788"]);
  assert.equal(enabled.probeUrl, "https://example.test/");
  assert.equal(enabled.tcp.client.available, false);
  assert.match(enabled.tcp.client.reason, /tcp-stats-agent/);
  assert.deepEqual(enabled.tcpSeries, []);
  assert.deepEqual(enabled.probes, []);
});
