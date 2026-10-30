import express from "express";
import { corsPolicy } from "./middleware/cors.js";
import { errorHandler } from "./middleware/error.js";
import { createGatewayRuntime } from "./runtime/gateway-runtime.js";
import type { GatewayRuntime } from "./runtime/gateway-runtime.js";

/** Importing app.ts never binds a socket. The resource handlers are the existing
 * gateway implementation, including real streaming, billing, OAuth and workers. */
export async function createApp(options: { runtime?: GatewayRuntime } = {}) {
  const runtime = options.runtime ?? await createGatewayRuntime();
  const app = express();
  app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
  app.use(corsPolicy());
  // The data-plane must receive the original streaming body. Resource-specific
  // parsing already enforces limits; express.json here would consume the body.
  app.use(runtime.routes);
  app.use(errorHandler);
  // No catch-all: unmatched routes retain Express's default Cannot GET response.
  return { app, runtime, close: () => runtime.close() };
}
