import { access } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';

export type SecretEnvironment = Record<string, string | undefined>;
export interface SecretOptions { env?: SecretEnvironment; required?: boolean }
export interface VaultOptions { env?: SecretEnvironment; timeoutMs?: number }
export interface HydrateOptions extends VaultOptions { names?: readonly string[] }
const DEFAULT_SECRET_DIR = '/run/secrets';
function nonEmpty(value: unknown): string | null {
  return value !== undefined && value !== null && String(value).trim() !== '' ? String(value).trim() : null;
}
function fileValue(file: string | null): string | null {
  try {
    if (file === null) return null;
    const value = readFileSync(file, 'utf8').trim();
    return value || null;
  } catch { return null; }
}
/** Explicit env > explicit file > uppercase mounted file > lowercase file. */
export function secretFileCandidates(name: unknown, env: SecretEnvironment = process.env): string[] {
  const key = String(name || '').trim();
  if (!key) return [];
  const explicit = nonEmpty(env[`${key}_FILE`]);
  const directory = nonEmpty(env.SECRET_FILES_DIR) || DEFAULT_SECRET_DIR;
  return [...new Set([explicit, path.join(directory, key), path.join(directory, key.toLowerCase())].filter((value): value is string => Boolean(value)))];
}
export function getSecret(name: unknown, { env = process.env, required = false }: SecretOptions = {}): string | null {
  const key = String(name || '').trim();
  const direct = nonEmpty(env[key]);
  if (direct) return direct;
  for (const candidate of secretFileCandidates(key, env)) {
    const value = fileValue(candidate);
    if (value) return value;
  }
  if (required) throw new Error(`Missing secret: ${key}`);
  return null;
}
export function secret(name: unknown, options: SecretOptions = {}): string | null { return getSecret(name, options); }
export function hydrateFileSecrets(names: readonly string[] | null | undefined, { env = process.env }: Pick<SecretOptions, 'env'> = {}): SecretEnvironment {
  for (const name of names || []) {
    if (nonEmpty(env[name])) continue;
    const value = getSecret(name, { env });
    if (value) env[name] = value;
  }
  return env;
}
export const DEFAULT_SECRET_NAMES = Object.freeze([
  'OFFLINE_ADMIN_PASSWORD', 'OFFLINE_USER_PASSWORD', 'POSTGRES_PASSWORD', 'REDIS_PASSWORD',
  'DATABASE_URL', 'REDIS_URL', 'OAUTH_CLIENT_ID', 'OAUTH_CLIENT_SECRET', 'OAUTH_TOKEN_ENCRYPTION_KEY',
  'KAFKA_API_KEY', 'KAFKA_SASL_USERNAME', 'KAFKA_SASL_PASSWORD',
  'KIBANA_USERNAME', 'KIBANA_PASSWORD', 'KIBANA_API_KEY',
  'LICENSE_PUBLIC_KEY', 'LICENSE_API_KEY', 'LICENSE_SERVER_TOKEN', 'SESSION_SECRET', 'JWT_SECRET',
]);
function vaultUrl(env: SecretEnvironment): string | null {
  const addr = nonEmpty(env.VAULT_ADDR);
  const mount = nonEmpty(env.VAULT_KV_MOUNT) || 'secret';
  const pathName = nonEmpty(env.VAULT_KV_PATH);
  if (!addr || !pathName) return null;
  return `${addr.replace(/\/$/, '')}/v1/${mount.replace(/^\/+|\/+$/g, '')}/data/${pathName.replace(/^\/+/, '')}`;
}
function property(value: unknown, key: string): unknown {
  return value !== null && (typeof value === 'object' || typeof value === 'function') ? Reflect.get(value, key) : undefined;
}
export async function readVaultSecrets({ env = process.env, timeoutMs = 5000 }: VaultOptions = {}): Promise<Record<string, unknown> | null> {
  const url = vaultUrl(env);
  const token = nonEmpty(env.VAULT_TOKEN) || nonEmpty(env.VAULT_AUTH_TOKEN) || fileValue(nonEmpty(env.VAULT_TOKEN_FILE));
  if (!url || !token) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { accept: 'application/json', 'x-vault-token': token };
    if (nonEmpty(env.VAULT_NAMESPACE)) headers['x-vault-namespace'] = env.VAULT_NAMESPACE!;
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`Vault request failed (${response.status})`);
    const body: unknown = await response.json();
    const outer = property(body, 'data');
    const data = property(outer, 'data') ?? outer;
    return data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : null;
  } finally { clearTimeout(timer); }
}
export async function hydrateVaultSecrets(names: readonly string[] = DEFAULT_SECRET_NAMES, { env = process.env, timeoutMs = 5000 }: VaultOptions = {}): Promise<SecretEnvironment> {
  const data = await readVaultSecrets({ env, timeoutMs });
  if (!data) return env;
  for (const name of names) {
    if (nonEmpty(env[name])) continue;
    const value = data[name] ?? data[name.toLowerCase()] ?? data[name.replaceAll('_', '-')];
    if (value !== undefined && value !== null && String(value).trim() !== '') env[name] = String(value).trim();
  }
  return env;
}
export async function hydrateSecrets(options: HydrateOptions = {}): Promise<SecretEnvironment> {
  const env = options.env || process.env;
  const names = options.names || DEFAULT_SECRET_NAMES;
  hydrateFileSecrets(names, { env });
  try { await hydrateVaultSecrets(names, { env, timeoutMs: options.timeoutMs || 5000 }); }
  catch (error) { if (String(env.SECRET_MANAGER || '').toLowerCase() === 'vault' || env.VAULT_REQUIRED === 'true') throw error; }
  return env;
}
export async function secretFileExists(file: Parameters<typeof access>[0]): Promise<boolean> {
  try { await access(file); return true; } catch { return false; }
}
