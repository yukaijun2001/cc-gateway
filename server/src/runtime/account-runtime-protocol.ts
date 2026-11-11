import type { ServerResponse } from "node:http";
import { transportAbortError } from '../domain/upstream-timeouts.js';
import type { UpstreamTimeouts } from '../domain/upstream-timeouts.js';

export function decodeRuntimeTimeouts(encoded: unknown, fallback: UpstreamTimeouts): UpstreamTimeouts {
  if (encoded === undefined) return fallback;
  try {
    if (typeof encoded !== 'string' || encoded.length > 256) throw Error();
    const value = JSON.parse(encoded);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
    for (const name of ['connectMs', 'headerMs', 'idleMs', 'totalMs']) {
      if (!Number.isSafeInteger(value[name]) || value[name] < (name === 'totalMs' ? 0 : 1) || value[name] > (name === 'totalMs' ? 2_147_483_000 : 900000)) throw Error();
    }
    return { connectMs: value.connectMs, headerMs: value.headerMs, idleMs: value.idleMs, totalMs: value.totalMs };
  } catch { throw Object.assign(new Error('runtime_timeouts_invalid'), { status: 400 }); }
}
/** Request-scoped transport metadata. Credentials must never enter Docker env. */
export function waitWritable(response: ServerResponse, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const clean = () => { response.off("drain", drain); response.off("close", close); response.off("error", close); signal?.removeEventListener("abort", close); };
    const drain = () => { clean(); resolve(); };
    const close = () => { clean(); reject(transportAbortError(signal)); };
    response.once("drain", drain); response.once("close", close); response.once("error", close); signal?.addEventListener("abort", close, { once: true });
    if (signal?.aborted || response.destroyed) close();
  });
}

export function decodeRuntimeTlsProfile(encoded: unknown) {
  if (!encoded) return null;
  if (typeof encoded !== "string" || encoded.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(encoded)) throw new Error("runtime_tls_profile_invalid");
  let input: unknown;
  try { input = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")); }
  catch { throw new Error("runtime_tls_profile_invalid"); }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("runtime_tls_profile_invalid");
  const fields = input as Record<string, unknown>;
  const profile = {} as RuntimeTlsProfile;
  for (const name of NUMERIC_TLS_FIELDS) {
    const value = fields[name] ?? [];
    const max = ["point_formats", "psk_modes"].includes(name) ? 255 : 65535;
    if (!Array.isArray(value) || value.length > 256 || value.some(id => !Number.isInteger(id) || id < 0 || id > max)) throw new Error("runtime_tls_profile_invalid");
    profile[name] = value;
  }
  const alpn = fields.alpn_protocols ?? ["http/1.1"];
  if (!Array.isArray(alpn) || alpn.length !== 1 || alpn[0] !== "http/1.1") throw new Error("runtime_tls_profile_invalid");
  profile.alpn_protocols = alpn;
  if (!profile.cipher_suites.length || !profile.extensions.length || !(profile.curves.length || profile.groups.length) || !profile.supported_versions.length) throw new Error("runtime_tls_profile_invalid");
  return profile;
}

const NUMERIC_TLS_FIELDS = ["cipher_suites", "extensions", "curves", "groups", "point_formats", "signature_algorithms", "supported_versions", "key_share_groups", "psk_modes"] as const;
export type RuntimeTlsProfile = Record<typeof NUMERIC_TLS_FIELDS[number], number[]> & { alpn_protocols: string[] };
