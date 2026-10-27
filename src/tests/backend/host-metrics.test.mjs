import assert from "node:assert/strict";
import { hostMetricsView, parseNetstatMac } from "../../backend/host-metrics.mjs";

const previous = Object.fromEntries(["HOST_METRICS_ENABLED", "HOST_METRICS_SCOPE", "DOCKER_METRICS_ENABLED"].map((key) => [key, process.env[key]]));
try {
  delete process.env.HOST_METRICS_SCOPE;
  process.env.DOCKER_METRICS_ENABLED = "false";
  process.env.HOST_METRICS_ENABLED = "false";
  const disabled = await hostMetricsView();
  assert.equal(disabled.current.host.available, false);
  assert.deepEqual(disabled.series, []);

  process.env.HOST_METRICS_ENABLED = "true";
  const first = await hostMetricsView();
  assert.equal(first.current.host.available, true);
  assert.equal(first.current.host.scope, "host");
  assert.equal(first.current.host.metric_sources.file_descriptors, "gateway-process");
  assert.equal(first.current.host.hostname.length > 0, true);
  assert.equal(first.current.host.cpu.coreCount > 0, true);
  assert.equal(first.current.host.memory.totalBytes > 0, true);
  assert.equal(first.current.host.system.uptimeSeconds > 0, true);
  assert.equal(first.current.containers.available, false);
  assert.equal(first.series.length, 1);
  const point = first.series[0];
  assert.equal(typeof point.cpu, "number");
  assert.equal(typeof point.mem, "number");
  assert.equal(typeof point.fdAllocated, "undefined");
  assert.equal(point.netRx, null, "first network sample has no rate interval");
  assert.equal(point.diskRead, null, "first disk sample has no rate interval");
  assert.equal(point.psiCpu, null, "unmeasured counters must not be fake zeroes");
  assert.equal(first.current.host.tcp.listenDropsPerSec, null);

  await new Promise((resolve) => setTimeout(resolve, 1100));
  const second = await hostMetricsView();
  assert.ok(second.series.length >= 1);
  assert.ok(second.series.at(-1).t >= first.series.at(-1).t);
  assert.equal(Number.isFinite(second.current.host.network.rxBytesPerSec), true);
  if (process.platform === "darwin") {
    assert.equal(second.current.host.diskIo.available, false);
    assert.equal(second.current.host.diskIo.readBytesPerSec, null);
    assert.equal(second.current.host.diskIo.reason, "disk_counters_unsupported");
  }
  const netstat = parseNetstatMac(`Name Mtu Network Address Ipkts Ierrs Ibytes Opkts Oerrs Obytes Coll
lo0 16384 <Link#1> 900 0 9000 900 0 9000 0
en0 1500 <Link#2> aa:bb:cc:dd:ee:ff 100 2 1000 200 3 2000 0
utun0 1500 <Link#3> 10 0 100 20 0 200 0
en0 1500 192.0.2 192.0.2.1 100 - 1000 200 - 2000 -`);
  assert.equal(netstat.size, 2);
  assert.equal(netstat.get("en0").rxErrors, 2);
  assert.equal(netstat.get("en0").txErrors, 3);
  assert.equal(netstat.get("utun0").rxBytes, 100);
  assert.equal(netstat.get("utun0").rxErrors, 0);
  assert.equal(netstat.get("utun0").rxDropped, null);

  process.env.HOST_METRICS_SCOPE = "container";
  let stored = null;
  const reads = [], writes = [];
  const cache = {
    async get(key) { reads.push(key); return stored; },
    async set(key, value, ttl) { writes.push({ key, ttl }); stored = value; },
  };
  const container = await hostMetricsView({ cache });
  assert.equal(container.current.host.scope, "container");
  assert.match(container.current.host.scope_note, /内核\/虚拟机/);
  assert.equal(container.current.host.metric_sources.disk, "container-mounted-filesystem");
  assert.equal(container.current.host.metric_sources.network, "current-network-namespace");
  assert.equal(writes.length, 1);
  assert.equal(writes[0].ttl, 1000);
  assert.equal(writes[0].key, `host-metrics:v1:${encodeURIComponent(container.current.host.hostname)}:container`);
  const cached = await hostMetricsView({ cache });
  assert.strictEqual(cached, container);
  assert.equal(reads.length, 2);
  assert.equal(writes.length, 1);

  const expired = { ...container, generated_at: new Date(Date.now() - 2000).toISOString() };
  stored = expired;
  const refreshed = await hostMetricsView({ cache });
  assert.notStrictEqual(refreshed, expired);
  assert.equal(writes.length, 2);

  process.env.HOST_METRICS_SCOPE = "host";
  const host = await hostMetricsView({ cache });
  assert.equal(host.current.host.scope, "host");
  assert.match(reads.at(-1), /:host$/);
  assert.equal(writes.length, 3);

  const unavailableCache = { async get() { throw new Error("redis_down"); }, async set() { throw new Error("redis_down"); } };
  assert.equal((await hostMetricsView({ cache: unavailableCache })).current.host.available, true);
  process.env.HOST_METRICS_ENABLED = "false";
  await hostMetricsView({ cache });
  assert.equal(reads.length, 4, "disabled metrics must not read any cached enabled snapshot");

  console.log("host metrics: PASS (real sampling, scope metadata, 1-second cache, expiry, host separation, cache outage fallback)");
} finally {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
