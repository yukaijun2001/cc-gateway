import { existsSync, readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

type Metadata = Record<string, unknown>;
export interface SystemInfoOptions {
  env?: NodeJS.ProcessEnv;
  packageMetadata?: Metadata;
  buildMetadata?: Metadata;
  runtime?: Pick<NodeJS.Process, 'uptime' | 'version' | 'platform' | 'arch'>;
  startedAt?: unknown;
  containerDetected?: boolean;
}

function readJson(url: URL): Metadata {
  try {
    const value = JSON.parse(readFileSync(url, "utf8"));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

const packageInfo = readJson(new URL("../../../src/package.json", import.meta.url));
const buildInfo = readJson(new URL("../../../src/build-info.json", import.meta.url));
const processStartedAt = new Date(performance.timeOrigin).toISOString();
const inContainer = existsSync("/.dockerenv") || existsSync("/run/.containerenv");

function version(value: unknown) {
  return typeof value === "string" && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value) ? value : null;
}

function commit(value: unknown) {
  return typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value) ? value.toLowerCase() : null;
}

function timestamp(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  const result = new Date(time).toISOString();
  return result === value || result.replace(".000Z", "Z") === value ? result : null;
}

/** Frontend-compatible runtime facts, shared by both HTTP routing paths.
 * A build time or process start is not substituted for an unknown deployment
 * time, and an absent source revision remains null.
 */
export function getSystemInfo({
  env = process.env,
  packageMetadata = packageInfo,
  buildMetadata = buildInfo,
  runtime = process,
  startedAt = processStartedAt,
  containerDetected = inContainer,
}: SystemInfoOptions = {}) {
  const declaredDeployment = String(env.APP_DEPLOYMENT || "").trim().toLowerCase();
  const deployment = ["docker", "container", "native", "kubernetes"].includes(declaredDeployment)
    ? declaredDeployment : containerDetected ? "container" : "native";
  const uptime = Number(runtime.uptime());
  return {
    deployment,
    version: version(packageMetadata.version) || version(buildMetadata.version),
    commit: commit(env.APP_COMMIT) || commit(buildMetadata.commit),
    deployedAt: timestamp(env.APP_DEPLOYED_AT),
    nodeVersion: runtime.version,
    uptimeSec: Number.isFinite(uptime) && uptime >= 0 ? Math.floor(uptime) : 0,
    startedAt: timestamp(startedAt),
    builtAt: timestamp(buildMetadata.builtAt),
    platform: runtime.platform,
    arch: runtime.arch,
  };
}
