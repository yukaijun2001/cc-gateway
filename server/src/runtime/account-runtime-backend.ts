import { existsSync } from "node:fs";
/** Resolve the same source tree in a checkout and in the production image. */
export function runtimeBackendModule(name: string) {
  if (!["upstream-headers.mjs", "curl-fetch.mjs"].includes(name)) throw new Error("runtime_module_invalid");
  for (const relative of [`../../../server/compat/backend/${name}`]) {
    const candidate = new URL(relative, import.meta.url);
    if (existsSync(candidate)) return candidate.href;
  }
  throw new Error("runtime_backend_module_missing");
}
