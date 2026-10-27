import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { hostMetricsView } from "../../backend/host-metrics.mjs";

const requests = [];
let mode = "success";
const engine = http.createServer((req, res) => {
  requests.push(`${req.method} ${req.url}`);
  res.setHeader("content-type", "application/json");
  if (req.url === "/containers/json?all=1") {
    if (mode === "inventory-failed") { res.writeHead(503).end("{}"); return; }
    res.end(JSON.stringify([{ Id: "a".repeat(64), Names: ["/gateway"], Image: "gateway:test", Command: "node server.mjs", State: mode === "stopped" ? "exited" : "running", Status: "Up", Created: 100 } ]));
    return;
  }
  if (req.url === `/containers/${"a".repeat(64)}/stats?stream=false`) {
    if (mode === "failed") { res.writeHead(503).end("{}"); return; }
    if (mode === "missing") { res.end("{}"); return; }
    const stats = {
      cpu_stats: { online_cpus: 2, system_cpu_usage: 1000, cpu_usage: { total_usage: 250 } },
      precpu_stats: { system_cpu_usage: 500, cpu_usage: { total_usage: 50 } },
      memory_stats: { usage: 80_000_000, limit: 200_000_000, stats: { inactive_file: 10_000_000 } },
      networks: { eth0: { rx_bytes: 1234, tx_bytes: 5678 } },
      blkio_stats: { io_service_bytes_recursive: [{ op: "Read", value: 500 }, { op: "Write", value: 700 }] },
      pids_stats: { current: 12 },
    };
    if (mode === "partial") { delete stats.networks; delete stats.blkio_stats; delete stats.pids_stats; }
    res.end(JSON.stringify(stats));
    return;
  }
  res.writeHead(404).end(JSON.stringify({ message: "not_found" }));
});
engine.listen(0, "127.0.0.1");
await once(engine, "listening");
const previous = {
  enabled: process.env.DOCKER_METRICS_ENABLED,
  url: process.env.DOCKER_METRICS_URL,
  host: process.env.HOST_METRICS_ENABLED,
};
process.env.DOCKER_METRICS_ENABLED = "true";
process.env.DOCKER_METRICS_URL = `http://127.0.0.1:${engine.address().port}`;
process.env.HOST_METRICS_ENABLED = "true";
try {
  const view = await hostMetricsView();
  const snapshot = view.current.containers;
  assert.equal(snapshot.available, true);
  assert.equal(snapshot.adapter, "docker-engine-readonly-api");
  assert.equal(snapshot.containers.length, 1);
  assert.equal(snapshot.containers[0].name, "gateway");
  assert.equal(snapshot.containers[0].available, true);
  assert.equal(snapshot.containers[0].cpu_percent, 80);
  assert.equal(snapshot.containers[0].cpuPercent, 80);
  assert.equal(snapshot.containers[0].memory_used_bytes, 70_000_000);
  assert.equal(snapshot.containers[0].network_rx_bytes, 1234);
  assert.equal(snapshot.containers[0].network_tx_bytes, 5678);
  assert.equal(snapshot.containers[0].block_read_bytes, 500);
  assert.equal(snapshot.containers[0].block_write_bytes, 700);
  assert.equal(snapshot.containers[0].rxBytesPerSec, null, "initial counter has no rate sample");
  assert.equal(snapshot.containers[0].memoryUsedBytes, 70_000_000);
  assert.deepEqual(requests, ["GET /containers/json?all=1", `GET /containers/${"a".repeat(64)}/stats?stream=false`]);
  const second = (await hostMetricsView()).current.containers.containers[0];
  assert.equal(second.rxBytesPerSec, 0, "unchanged actual counters produce zero rate");

  mode = "failed";
  const failed = (await hostMetricsView()).current.containers;
  assert.equal(failed.available, false);
  assert.equal(failed.reason, "docker_stats_unavailable");
  assert.equal(failed.containers[0].available, false);
  assert.equal(failed.containers[0].stats_error, "docker_api_http_503");
  for (const key of ["cpuPercent", "memoryUsedBytes", "memoryLimitBytes", "memoryPercent", "rxBytesPerSec", "txBytesPerSec", "network_rx_bytes", "block_read_bytes", "pids"]) assert.equal(failed.containers[0][key], null);

  mode = "missing";
  const missing = (await hostMetricsView()).current.containers;
  assert.equal(missing.available, false);
  assert.equal(missing.containers[0].stats_error, "docker_stats_missing");
  assert.ok(missing.containers[0].missing_metrics.includes("cpu_percent"));

  mode = "partial";
  const partial = (await hostMetricsView()).current.containers;
  assert.equal(partial.available, true);
  assert.equal(partial.partial, true);
  assert.equal(partial.containers[0].network_rx_bytes, null);
  assert.equal(partial.containers[0].block_read_bytes, null);
  assert.equal(partial.containers[0].pids, null);
  assert.equal(partial.containers[0].cpuPercent, 80);

  mode = "stopped";
  const requestCount = requests.length;
  const stopped = (await hostMetricsView()).current.containers;
  assert.equal(stopped.available, true, "inventory is available with no running containers");
  assert.equal(stopped.containers[0].available, false);
  assert.equal(stopped.containers[0].cpuPercent, null);
  assert.equal(stopped.containers[0].stats_error, "container_not_running");
  assert.equal(requests.length, requestCount + 1, "stopped containers must not request live stats");

  mode = "inventory-failed";
  const unavailable = (await hostMetricsView()).current.containers;
  assert.equal(unavailable.available, false);
  assert.equal(unavailable.reason, "docker_unavailable");
  assert.deepEqual(unavailable.containers, []);
  console.log("docker metrics read-only API adapter: PASS (real HTTP fixture, UI fields, rates, failures, missing data, stopped containers)");
} finally {
  if (previous.enabled === undefined) delete process.env.DOCKER_METRICS_ENABLED;
  else process.env.DOCKER_METRICS_ENABLED = previous.enabled;
  if (previous.url === undefined) delete process.env.DOCKER_METRICS_URL;
  else process.env.DOCKER_METRICS_URL = previous.url;
  if (previous.host === undefined) delete process.env.HOST_METRICS_ENABLED;
  else process.env.HOST_METRICS_ENABLED = previous.host;
  engine.close();
}
