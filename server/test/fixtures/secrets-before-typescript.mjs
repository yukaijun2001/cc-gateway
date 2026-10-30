import { access } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Small secret-provider seam shared by the HTTP server and upstream adapters.
 *
 * Precedence is explicit environment value, *_FILE, then a mounted secret file
 * under SECRET_FILES_DIR (default /run/secrets). Vault KV v2 can hydrate the
 * same environment names at startup when VAULT_ADDR, VAULT_TOKEN and
 * VAULT_KV_PATH are configured. The runtime remains independent of the secret
 * provider used by the host.
 */
const DEFAULT_SECRET_DIR = "/run/secrets";

function nonEmpty(value) {
  return value !== undefined && value !== null && String(value).trim() !== "" ? String(value).trim() : null;
}

function fileValue(file) {
  try {
    const value = readFileSync(file, "utf8").trim();
    return value || null;
  } catch {
    return null;
  }
}

export function secretFileCandidates(name, env = process.env) {
  const key = String(name || "").trim();
  if (!key) return [];
  const explicit = nonEmpty(env[`${key}_FILE`]);
  const directory = nonEmpty(env.SECRET_FILES_DIR) || DEFAULT_SECRET_DIR;
  const basename = key.toLowerCase();
  return [...new Set([explicit, path.join(directory, key), path.join(directory, basename)].filter(Boolean))];
}

export function getSecret(name, { env = process.env, required = false } = {}) {
  const key = String(name || "").trim();
  const direct = nonEmpty(env[key]);
  if (direct) return direct;
  for (const candidate of secretFileCandidates(key, env)) {
    const value = fileValue(candidate);
    if (value) return value;
  }
  if (required) throw new Error(`Missing secret: ${key}`);
  return null;
}

/** Resolve a secret without throwing; useful for optional upstream adapters. */
export function secret(name, options = {}) {
  return getSecret(name, options);
}

/**
 * Hydrate selected names from files and (optionally) Vault into process.env.
 * Explicit values always win. This is intentionally synchronous for files so
 * config consumers can safely call getSecret() at any time after startup.
 */
export function hydrateFileSecrets(names, { env = process.env } = {}) {
  for (const name of names || []) {
    if (nonEmpty(env[name])) continue;
    const value = getSecret(name, { env });
    if (value) env[name] = value;
  }
  return env;
}

export const DEFAULT_SECRET_NAMES = Object.freeze([
  "OFFLINE_ADMIN_PASSWORD", "OFFLINE_USER_PASSWORD", "POSTGRES_PASSWORD", "REDIS_PASSWORD",
  "DATABASE_URL", "REDIS_URL", "OAUTH_CLIENT_ID", "OAUTH_CLIENT_SECRET", "OAUTH_TOKEN_ENCRYPTION_KEY",
  "KAFKA_API_KEY", "KAFKA_SASL_USERNAME", "KAFKA_SASL_PASSWORD",
  "KIBANA_USERNAME", "KIBANA_PASSWORD", "KIBANA_API_KEY",
  "LICENSE_PUBLIC_KEY", "LICENSE_API_KEY", "LICENSE_SERVER_TOKEN", "SESSION_SECRET", "JWT_SECRET",
]);

function vaultUrl(env) {
  const addr = nonEmpty(env.VAULT_ADDR);
  const mount = nonEmpty(env.VAULT_KV_MOUNT) || "secret";
  const pathName = nonEmpty(env.VAULT_KV_PATH);
  if (!addr || !pathName) return null;
  return `${addr.replace(/\/$/, "")}/v1/${mount.replace(/^\/+|\/+$/g, "")}/data/${pathName.replace(/^\/+/, "")}`;
}

/**
 * Fetch a Vault KV v2 document and return its data object. Vault Agent users
 * can omit these settings and project files into /run/secrets instead.
 */
export async function readVaultSecrets({ env = process.env, timeoutMs = 5000 } = {}) {
  const url = vaultUrl(env);
  const token = nonEmpty(env.VAULT_TOKEN) || nonEmpty(env.VAULT_AUTH_TOKEN) || fileValue(nonEmpty(env.VAULT_TOKEN_FILE));
  if (!url || !token) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { accept: "application/json", "x-vault-token": token };
    if (nonEmpty(env.VAULT_NAMESPACE)) headers["x-vault-namespace"] = env.VAULT_NAMESPACE;
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`Vault request failed (${response.status})`);
    const body = await response.json();
    const data = body?.data?.data ?? body?.data;
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } finally {
    clearTimeout(timer);
  }
}

export async function hydrateVaultSecrets(names = DEFAULT_SECRET_NAMES, { env = process.env, timeoutMs = 5000 } = {}) {
  const data = await readVaultSecrets({ env, timeoutMs });
  if (!data) return env;
  for (const name of names) {
    if (nonEmpty(env[name])) continue;
    const value = data[name] ?? data[name.toLowerCase()] ?? data[name.replaceAll("_", "-")];
    if (value !== undefined && value !== null && String(value).trim() !== "") env[name] = String(value).trim();
  }
  return env;
}

export async function hydrateSecrets(options = {}) {
  const env = options.env || process.env;
  const names = options.names || DEFAULT_SECRET_NAMES;
  hydrateFileSecrets(names, { env });
  try {
    await hydrateVaultSecrets(names, { env, timeoutMs: options.timeoutMs || 5000 });
  } catch (error) {
    if (String(env.SECRET_MANAGER || "").toLowerCase() === "vault" || env.VAULT_REQUIRED === "true") throw error;
    // File/env mode is deliberately fail-soft; readiness and upstream adapters
    // still expose missing credentials rather than fabricating success.
  }
  return env;
}

export async function secretFileExists(file) {
  try { await access(file); return true; } catch { return false; }
}
