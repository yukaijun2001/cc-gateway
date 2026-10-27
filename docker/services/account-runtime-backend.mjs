import { existsSync } from "node:fs";
/** Source checkout and container image deliberately use different layouts. */
export function runtimeBackendModule(name) {
  if (!["upstream-headers.mjs", "curl-fetch.mjs"].includes(name)) throw new Error("runtime_module_invalid");
  const installed = new URL(`../backend/${name}`, import.meta.url);
  return existsSync(installed) ? installed.href : new URL(`../../src/backend/${name}`, import.meta.url).href;
}
