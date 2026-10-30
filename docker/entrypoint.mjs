#!/usr/bin/env node
// Compatibility entry: source checkout and the historical /app/docker-entrypoint.mjs image path.
await import(new URL(import.meta.url.endsWith("/docker-entrypoint.mjs") ? "./server/dist/runtime/container-entrypoint.js" : "../server/dist/runtime/container-entrypoint.js", import.meta.url));
