import type { BackendRepository } from './backend-contracts.js';
interface BackendEntryOptions { dataFile?: string; seed?: unknown; env?: NodeJS.ProcessEnv; clock?: () => number; sessionTtlMs?: number }
interface TokenRequest { headers?: { authorization?: string; cookie?: string } }
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { JsonStore } from "../domain/store.js";
import { createConfiguredStore, createConfiguredCache, PostgresStore, RedisCache, NullCache } from "../domain/adapters.js";
import { BackendService, BackendError } from "./backend-service.js";
import { createBackendRouter } from "../routes/resource-router.js";

function defaultBackendDataFile() {
  const checkout = fileURLToPath(new URL("../../../src/data/backend.json", import.meta.url));
  const image = fileURLToPath(new URL("../../data/backend.json", import.meta.url));
  if (existsSync(path.dirname(checkout))) return checkout;
  if (existsSync(path.dirname(image))) return image;
  return checkout;
}

/**
 * Construct the local backend without opening sockets or making network
 * requests.  The HTTP server can call this factory during startup and map the
 * service methods to its existing `/api` routes.
 */
export async function createBackend({
  dataFile = process.env.REBUILD_DATA_FILE || defaultBackendDataFile(),
  seed = null,
  env = process.env,
  clock,
  sessionTtlMs,
}: BackendEntryOptions = {}) {
  const store = createConfiguredStore({ dataFile: path.resolve(dataFile), seed, env });
  const service = new BackendService(store as unknown as BackendRepository, { env, clock, sessionTtlMs });
  await service.init();
  return service;
}

export { JsonStore, PostgresStore, RedisCache, NullCache, createConfiguredStore, createConfiguredCache, BackendService, BackendError, createBackendRouter };
export * from "../domain/schema.js";

export function errorPayload(error: unknown) {
  if (error instanceof BackendError) {
    return { status: error.status, body: { error: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) } };
  }
  return { status: 500, body: { error: "server_error", message: "Internal server error" } };
}

export function bearerToken(request: TokenRequest | null | undefined) {
  const value = request?.headers?.authorization || "";
  return /^Bearer\s+/i.test(value) ? value.replace(/^Bearer\s+/i, "").trim() : null;
}

export function cookieToken(request: TokenRequest | null | undefined, cookieName = "offline_session") {
  const value = request?.headers?.cookie || "";
  for (const part of value.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) continue;
    const name = part.slice(0, index).trim();
    if (name === cookieName) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

export function requestToken(request: TokenRequest | null | undefined) {
  return bearerToken(request) || cookieToken(request);
}
