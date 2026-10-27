import path from "node:path";
import { fileURLToPath } from "node:url";
import { JsonStore } from "./store.mjs";
import { createConfiguredStore, createConfiguredCache, PostgresStore, RedisCache, NullCache } from "./adapters.mjs";
import { BackendService, BackendError } from "./service.mjs";
import { createBackendRouter } from "./router.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/**
 * Construct the local backend without opening sockets or making network
 * requests.  The HTTP server can call this factory during startup and map the
 * service methods to its existing `/api` routes.
 */
export async function createBackend({
  dataFile = process.env.REBUILD_DATA_FILE || path.join(HERE, "..", "data", "backend.json"),
  seed = null,
  env = process.env,
  clock,
  sessionTtlMs,
} = {}) {
  const store = createConfiguredStore({ dataFile: path.resolve(dataFile), seed, env });
  const service = new BackendService(store, { env, clock, sessionTtlMs });
  await service.init();
  return service;
}

export { JsonStore, PostgresStore, RedisCache, NullCache, createConfiguredStore, createConfiguredCache, BackendService, BackendError, createBackendRouter };
export * from "./schema.mjs";

export function errorPayload(error) {
  if (error instanceof BackendError) {
    return { status: error.status, body: { error: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) } };
  }
  return { status: 500, body: { error: "server_error", message: "Internal server error" } };
}

export function bearerToken(request) {
  const value = request?.headers?.authorization || "";
  return /^Bearer\s+/i.test(value) ? value.replace(/^Bearer\s+/i, "").trim() : null;
}

export function cookieToken(request, cookieName = "offline_session") {
  const value = request?.headers?.cookie || "";
  for (const part of value.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) continue;
    const name = part.slice(0, index).trim();
    if (name === cookieName) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

export function requestToken(request) {
  return bearerToken(request) || cookieToken(request);
}
