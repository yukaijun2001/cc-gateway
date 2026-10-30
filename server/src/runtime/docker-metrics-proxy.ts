#!/usr/bin/env node
/**
 * Tiny Docker Engine socket allow-list adapter for the host-monitor page.
 * Only GET /containers/json?all=1 and stats for container IDs returned by that
 * inventory call are forwarded. It deliberately exposes no exec, logs, inspect,
 * image, network, volume or mutation API routes.
 */
import http, { type ServerResponse } from "node:http";

const socketPath = process.env.DOCKER_SOCKET_PATH || "/var/run/docker.sock";
const host = process.env.DOCKER_METRICS_PROXY_HOST || "0.0.0.0";
const port = Number(process.env.DOCKER_METRICS_PROXY_PORT || 2375);
const knownIds = new Set<unknown>();
let inventoryAt = 0;

function respond(res: ServerResponse, status: number, value: unknown) {
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

function forward(pathname: string, res: ServerResponse, { inventory = false } = {}) {
  const request = http.request({ socketPath, path: pathname, method: "GET", timeout: 5000 }, (upstream) => {
    const chunks: Buffer[] = [];
    upstream.on("data", (chunk) => chunks.push(chunk));
    upstream.on("end", () => {
      const body = Buffer.concat(chunks);
      if (inventory && upstream.statusCode === 200) {
        try {
          const rows: unknown = JSON.parse(body.toString("utf8"));
          knownIds.clear();
          for (const row of (Array.isArray(rows) ? rows : []) as Array<{ Id?: unknown }>) {
            if (/^[a-f0-9]{12,64}$/i.test(String(row.Id || ""))) knownIds.add(row.Id);
          }
          inventoryAt = Date.now();
        } catch {}
      }
      res.writeHead(upstream.statusCode || 502, {
        "content-type": upstream.headers["content-type"] || "application/json",
        "cache-control": "no-store",
        "content-length": body.length,
      });
      res.end(body);
    });
  });
  request.on("timeout", () => request.destroy(new Error("docker_socket_timeout")));
  request.on("error", (error) => {
    if (!res.headersSent) respond(res, 503, { message: error.message || "docker_socket_unavailable" });
    else res.destroy(error);
  });
  request.end();
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET") return respond(res, 405, { message: "method_not_allowed" });
  const url = new URL(req.url || "/", "http://docker-metrics-proxy");
  if (url.pathname === "/_ping" && url.search === "") return respond(res, 200, { ok: true });
  if (url.pathname === "/containers/json" && url.search === "?all=1") {
    return forward("/containers/json?all=1", res, { inventory: true });
  }
  const stats = /^\/containers\/([a-f0-9]{12,64})\/stats$/.exec(url.pathname);
  if (stats && url.search === "?stream=false") {
    const id = stats[1];
    if (Date.now() - inventoryAt > 60_000 || !knownIds.has(id)) return respond(res, 404, { message: "container_not_in_recent_inventory" });
    return forward(`/containers/${id}/stats?stream=false`, res);
  }
  return respond(res, 403, { message: "docker_endpoint_not_allowed" });
});

server.listen(port, host, () => console.log(`Docker read-only metrics proxy listening at http://${host}:${port}`));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
