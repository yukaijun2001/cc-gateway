import { existsSync } from "node:fs";
/** Resolve the same source tree in a checkout and in the production image. */
export function runtimeBackendModule(name: string) {
  if (!["upstream-headers.mjs", "curl-fetch.mjs"].includes(name)) throw new Error("runtime_module_invalid");
  // The production image contains compiled domain modules, but not the
  // checkout's server/compat directory. Resolve the adjacent compiled module
  // first, retaining the old checkout path only as a compatibility fallback.
  for (const relative of [`../domain/${name.replace(/\.mjs$/, ".js")}`, `../../../server/compat/backend/${name}`]) {
    const candidate = new URL(relative, import.meta.url);
    if (existsSync(candidate)) return candidate.href;
  }
  throw new Error("runtime_backend_module_missing");
}
