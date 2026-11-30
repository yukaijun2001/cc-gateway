#!/usr/bin/env node
// TLS Sidecar: local observability endpoint for the gateway's Claude Code
// TLS/HTTP2 fingerprint profile. The gateway itself talks upstream through
// curl (see CLAUDE_UPSTREAM_TRANSPORT in server.mjs) so the handshake matches
// the captured claude-code client; this sidecar exposes the profile that is
// currently in effect so the console can probe it.
import { createServer, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createConfiguredStore } from "../domain/adapters.js";

const APP_DIR = fileURLToPath(new URL("../../../src/", import.meta.url));

const HOST = String(process.env.TLS_SIDECAR_HOST || "127.0.0.1").trim();
const PORT = Number(process.env.TLS_SIDECAR_PORT || 39090);
const STATE_FILE = String(process.env.TLS_SIDECAR_STATE_FILE || path.join(APP_DIR, ".data", "state.json")).trim();
const persistenceBackend = String(process.env.STORAGE_BACKEND || process.env.PERSISTENCE_BACKEND || (process.env.DATABASE_URL ? "postgres" : "json")).toLowerCase();
const store: { collection(name: string): Promise<unknown[]>; init(): Promise<unknown>; close?: () => Promise<unknown> } | null = ["postgres", "postgresql", "pg"].includes(persistenceBackend)
  ? createConfiguredStore({ dataFile: STATE_FILE, env: process.env })
  : null;
const SERVICE_VERSION = "1.0.0";
const STARTED_AT = Date.now();

// Only the TLS profile collection is needed. Reading the whole persisted
// state here (a full-state read) loads every history table into this small
// container on each 5s healthcheck and got it OOM-killed in production.
async function readTlsProfiles(): Promise<unknown[]> {
  if (store) return store.collection("tlsProfiles");
  const state = JSON.parse(await readFile(STATE_FILE, "utf8")) as { tlsProfiles?: unknown } | null;
  return Array.isArray(state?.tlsProfiles) ? state.tlsProfiles : [];
}

async function activeProfile() {
  const profiles = (await readTlsProfiles()) as Array<Record<string, unknown> | null>;
  const profile = profiles.find((item) => item?.is_default === true) || profiles[0] || null;
  if (!profile) return null;
  return {
    id: profile.id ?? null,
    name: profile.name ?? null,
    revision: profile.revision ?? null,
    ja3: profile.ja3 ?? null,
    ja3n: profile.ja3n ?? null,
    ja4: profile.ja4 ?? null,
    alpn_protocols: Array.isArray(profile.alpn_protocols) ? profile.alpn_protocols : [],
    config_yaml_present: typeof profile.config_yaml === "string" && profile.config_yaml.length > 0,
  };
}

async function healthPayload() {
  const profile = await activeProfile();
  return {
    ok: true,
    status: "alive",
    service: "tls-sidecar",
    version: SERVICE_VERSION,
    pid: process.pid,
    uptime_s: Math.floor((Date.now() - STARTED_AT) / 1000),
    transport: "curl",
    profile_id: profile?.id ?? null,
    ja3: profile?.ja3 ?? null,
    ja4: profile?.ja4 ?? null,
    alpn: profile?.alpn_protocols ?? [],
  };
}

function send(res: ServerResponse, status: number, payload: unknown) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, { ok: false, error: "method_not_allowed" });
  }
  if (url.pathname === "/healthz" || url.pathname === "/health" || url.pathname === "/") {
    try { return send(res, 200, await healthPayload()); }
    catch { return send(res, 503, { ok: false, status: "unavailable", service: "tls-sidecar", error: "state_store_unavailable" }); }
  }
  if (url.pathname === "/fingerprint") {
    try {
      const profile = await activeProfile();
      if (!profile) return send(res, 503, { ok: false, error: "no_tls_profile" });
      return send(res, 200, { ok: true, profile });
    } catch { return send(res, 503, { ok: false, error: "state_store_unavailable" }); }
  }
  return send(res, 404, { ok: false, error: "not_found" });
});

await store?.init();
server.listen(PORT, HOST, () => {
  process.stdout.write(
    `${JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "info",
      event: "tls_sidecar_listening",
      host: HOST,
      port: PORT,
      probe_url: `http://${HOST}:${PORT}/healthz`,
    })}\n`,
  );
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => server.close(async () => { await store?.close?.().catch(() => undefined); process.exit(0); }));
}
