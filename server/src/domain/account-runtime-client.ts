import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { accountUpstreamHeaders } from "./upstream-headers.js";
import type { UpstreamTimeouts } from './upstream-timeouts.js';

function digest(value: unknown) {
  const id = String(value || "");
  if (!/^[A-Za-z0-9._:-]{1,160}$/.test(id)) throw Object.assign(new Error("account_runtime_account_id_invalid"), { status: 400, code: "account_runtime_account_id_invalid" });
  return createHash("sha256").update(id).digest("hex");
}

async function runtimeToken(env: NodeJS.ProcessEnv) {
  const direct = String(env.ACCOUNT_RUNTIME_CONTROL_TOKEN || "").trim();
  if (direct) return direct;
  const file = String(env.ACCOUNT_RUNTIME_CONTROL_TOKEN_FILE || "/run/secrets/account_runtime_control_token");
  try { return (await readFile(file, "utf8")).trim(); }
  catch { return ""; }
}

function runtimeConfig(env = process.env) {
  const base = String(env.ACCOUNT_RUNTIME_CONTROLLER_URL || "").trim().replace(/\/$/, "");
  const key = String(env.ACCOUNT_RUNTIME_CONTROL_TOKEN || "").trim();
  return { base, key };
}

/** Returns account's SHA-256 identity. The raw account identifier never becomes a Docker name, label or environment value. */
export function accountRuntimeIdentity(accountId: unknown) {
  return digest(accountId);
}

/**
 * Real Messages request through a per-account worker. `authorization` is
 * forwarded only on this single internal request; it is never written to
 * worker environment, Docker labels, logs or persistent storage.
 *
 * @param {{accountId:string, endpoint?:string, payload:object, headers:object, signal?:AbortSignal, proxyUrl?:string, env?:NodeJS.ProcessEnv, fetchImpl?:typeof fetch}} input
 * @returns {Promise<Response>}
 */
export interface InferenceInput {
  accountId: string; endpoint?: string; payload: object; headers?: Record<string, string | undefined>;
  signal?: AbortSignal; proxyUrl?: string; tlsProfile?: unknown; timeouts?: UpstreamTimeouts; env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch;
}
export async function proxyAccountInference({ accountId, endpoint, payload, headers = {}, signal, proxyUrl, tlsProfile, timeouts, env = process.env, fetchImpl = fetch }: InferenceInput) {
  const hash = digest(accountId);
  const { base } = runtimeConfig(env);
  const token = await runtimeToken(env);
  if (!base || token.length < 32) throw Object.assign(new Error("account_runtime_unavailable"), { status: 503, code: "account_runtime_unavailable" });
  return fetchImpl(`${base}/v1/accounts/${hash}/messages`, {
    method: "POST",
    headers: {
      ...accountUpstreamHeaders(headers),
      "authorization": String(headers.authorization || ""),
      "anthropic-version": String(headers["anthropic-version"] || "2023-06-01"),
      ...(headers["anthropic-beta"] ? { "anthropic-beta": headers["anthropic-beta"] } : {}),
      accept: String(headers.accept || "application/json"),
      "content-type": "application/json",
      ...(headers["accept-encoding"] ? { "accept-encoding": headers["accept-encoding"] } : {}),
      "x-account-runtime-control-token": token,
      ...(timeouts ? { 'x-runtime-timeouts': JSON.stringify(timeouts) } : {}),
      ...(proxyUrl ? { "x-runtime-proxy": proxyUrl } : {}),
      ...(tlsProfile && typeof tlsProfile === "object" ? { "x-runtime-tls-profile": Buffer.from(JSON.stringify(tlsProfile)).toString("base64url") } : {}),
      "x-anthropic-endpoint": endpoint || "https://api.anthropic.com/v1/messages",
    },
    body: JSON.stringify(payload),
    signal,
    redirect: "manual",
  });
}

/**
 * Management helper. Only opaque, label-verified account identities reach the
 * isolated controller. Controller never provides Docker socket/API pass-through.
 */
export interface RuntimeRequestInput { accountId: string; action?: string; method?: string; query?: string; env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch }
export async function accountRuntimeRequest({ accountId, action = "status", method = "GET", query = "", env = process.env, fetchImpl = fetch }: RuntimeRequestInput): Promise<unknown> {
  const hash = digest(accountId);
  const { base } = runtimeConfig(env);
  const token = await runtimeToken(env);
  if (!base || token.length < 32) throw Object.assign(new Error("account_runtime_unavailable"), { status: 503, code: "account_runtime_unavailable" });
  const response = await fetchImpl(`${base}/v1/accounts/${hash}${action === "status" ? "" : `/${encodeURIComponent(action)}`}${query}`, {
    method,
    headers: { "x-account-runtime-control-token": token },
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  let body: unknown;
  try { body = await response.json(); } catch { body = null; }
  if (!response.ok) throw Object.assign(new Error((body as { error?: string } | null)?.error || "account_runtime_unavailable"), { status: response.status, code: (body as { error?: string } | null)?.error || "account_runtime_unavailable" });
  return body;
}

/** Called while the account store transaction is locked, before committing a
 * lifecycle transition. Active inference leases prevent destroying in-flight
 * requests. Native-only deployments have no controller and no owned workers.
 */
export interface RuntimeAccount {
  id: string; inference_backend?: unknown; deleted_at?: unknown; status?: unknown; enabled?: unknown;
  gateway_leases?: Array<{ expires_at?: unknown } | null>;
}
export async function transitionAccountRuntime(before: RuntimeAccount, after: Partial<RuntimeAccount>, { env = process.env, fetchImpl = fetch }: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch } = {}) {
  if (String(before.inference_backend || "native").toLowerCase() !== "docker" || !runtimeConfig(env).base) return;
  const remove = Boolean(after.deleted_at) || after.status === "archived" || String(after.inference_backend || "native").toLowerCase() !== "docker";
  const stop = !remove && ((after.status === "disabled" && before.status !== "disabled") || (after.enabled === false && before.enabled !== false));
  if (!remove && !stop) return;
  if ((Array.isArray(before.gateway_leases) ? before.gateway_leases : []).some(lease => Number(lease?.expires_at) > Date.now())) {
    throw Object.assign(new Error("Wait for active account requests to finish before changing its runtime"), { status: 409, code: "account_runtime_busy" });
  }
  try {
    const state = await accountRuntimeRequest({ accountId: before.id, action: remove ? "remove" : "stop", method: "POST", env, fetchImpl });
    const result = state as { ok?: unknown; running?: unknown } | null;
    if (result?.ok !== true || result.running !== false) throw new Error("runtime_transition_not_confirmed");
  } catch {
    // Never echo controller URLs, bearer material or arbitrary remote errors.
    throw Object.assign(new Error("Runtime cleanup failed; account configuration was not changed"), { status: 503, code: "account_runtime_transition_failed" });
  }
}
