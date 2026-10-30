import type { LicenseStore, LicenseEnvironment, LicenseConfiguration, ResolvedLicenseConfiguration } from "./license-contracts.js";
import { createHash, createPublicKey, randomUUID } from "node:crypto";
import { licenseConfig, openSecret, sealSecret } from "./integrations.js";

export const LICENSE_CONFIGURATION_KEY = "monitoring_license_config";
const fields = new Set(["public_key", "issuer", "audience", "server_url", "api_key", "clear_api_key", "timeout_ms", "clock_skew_sec"]);
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

export class LicenseConfigurationError extends Error {
  declare readonly status: number;
  declare readonly code: string;
  constructor(status: number, code: string, message: string) { super(message); this.name = "LicenseConfigurationError"; this.status = status; this.code = code; }
}
function invalid(code: string, message: string, status = 400): never { throw new LicenseConfigurationError(status, code, message); }

export function normalizeLicenseServerUrl(value: unknown): string {
  if (value === "") return "";
  try {
    const url = new URL(value as string);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw Error();
    return url.toString();
  } catch { invalid("license_server_url_invalid", "授权服务 URL 必须是无内嵌凭证、查询参数或 fragment 的 HTTP(S) 地址。"); }
}

function publicKey(value: string): string {
  if (!value) return "";
  if (/PRIVATE KEY/.test(value) || !/^-----BEGIN (?:RSA )?PUBLIC KEY-----/.test(value)) invalid("license_public_key_invalid", "只能填写 PEM 验证公钥，不能上传签名私钥。");
  try {
    const key = createPublicKey(value);
    const type = key.asymmetricKeyType!;
    if (!["rsa", "rsa-pss", "ec", "ed25519", "ed448"].includes(type)
      || (["rsa", "rsa-pss"].includes(type) && (key.asymmetricKeyDetails?.modulusLength as number) < 2048)
      || (type === "ec" && !["prime256v1", "secp384r1", "secp521r1"].includes(key.asymmetricKeyDetails?.namedCurve as string))) throw Error();
    return key.export({ type: "spki", format: "pem" }).toString();
  } catch { invalid("license_public_key_invalid", "验证公钥无效或使用了不支持的密钥类型/强度。"); }
}

function normalizedText(value: unknown, name: string, max = 1024): string {
  if (typeof value !== "string" || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) invalid("license_config_invalid", `${name} 必须是长度有效的字符串。`);
  return value.trim();
}

function integer(value: unknown, name: string, min: number, max: number): number {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(number) || (number as number) < min || (number as number) > max) invalid("license_config_invalid", `${name} 必须是 ${min}–${max} 之间的整数。`);
  return number as number;
}

function validate(value: Record<string, unknown>) {
  return {
    public_key: publicKey(normalizedText(value.public_key, "public_key", 32768)),
    issuer: normalizedText(value.issuer, "issuer"), audience: normalizedText(value.audience, "audience"),
    server_url: normalizeLicenseServerUrl(normalizedText(value.server_url, "server_url", 4096)),
    timeout_ms: integer(value.timeout_ms, "timeout_ms", 100, 120000),
    clock_skew_sec: integer(value.clock_skew_sec, "clock_skew_sec", 0, 300),
  };
}

/** Database settings override env/files as one complete snapshot. Reads never
 * mutate process.env, and unavailable ciphertext never falls back to a secret
 * for another configuration. This internal DTO must be passed through public*
 * before returning it to a browser.
 */
export async function readLicenseConfiguration(store: LicenseStore, { env = process.env }: { env?: LicenseEnvironment } = {}): Promise<LicenseConfiguration> {
  // Production trust roots are supplied with the image/deployment. Customer
  // console administrators must never be able to replace them with their own
  // signing key or an always-active status endpoint.
  const locked = String(env.NODE_ENV || "").trim().toLowerCase() === "production";
  const row = locked ? null : (await store.collection("settings")).find(item => item.key === LICENSE_CONFIGURATION_KEY);
  if (!row) {
    const cfg = licenseConfig(env);
    return { public_key: cfg.publicKey, issuer: cfg.issuer, audience: cfg.audience,
      server_url: cfg.serverUrl, timeout_ms: cfg.timeoutMs, clock_skew_sec: cfg.clockSkewSec,
      api_key: cfg.apiKey, api_key_configured: Boolean(cfg.apiKey), credentials_readable: true,
      source: "environment", locked, updated_at: null, record_snapshot: locked ? null : "null" };
  }
  if (!object(row.value)) invalid("license_config_invalid", "已保存的授权验证配置无效，请重新保存。", 500);
  const value = row.value;
  const configured = Boolean(value.api_key_enc);
  const decrypted = configured ? openSecret(value.api_key_enc, { env }) : "";
  return { public_key: value.public_key ?? "", issuer: value.issuer ?? "", audience: value.audience ?? "",
    server_url: value.server_url ?? "", timeout_ms: value.timeout_ms ?? 8000, clock_skew_sec: value.clock_skew_sec ?? 60,
    api_key: decrypted || "", api_key_configured: configured, credentials_readable: !configured || decrypted !== null,
    source: "database", updated_at: row.updated_at ?? null, record_snapshot: JSON.stringify(row) };
}

export function publicLicenseConfiguration(config: LicenseConfiguration, { env = process.env }: { env?: LicenseEnvironment } = {}) {
  const warnings = [];
  let verifiedKey = "";
  try { verifiedKey = publicKey(String(config.public_key || "").trim()); }
  catch { warnings.push("已配置公钥无效，请替换为签发方提供的 PEM 验证公钥。"); }
  if (!config.public_key) warnings.push("尚未配置验证公钥；保存配置不会自动激活授权。");
  if (!config.issuer) warnings.push("未设置 issuer 匹配条件，请按签发方要求填写。");
  if (!config.audience) warnings.push("未设置 audience 匹配条件，请按签发方要求填写。");
  if (config.credentials_readable === false) warnings.push("授权服务 API 密钥无法解密，请恢复部署加密密钥或重新填写/清除 API 密钥。");
  // Even legacy configuration errors must never cause a signing private key
  // or a URL-embedded secret to be reflected into a page/API response.
  let server = "";
  try { server = normalizeLicenseServerUrl(config.server_url || ""); }
  catch { warnings.push("已配置授权服务 URL 无效，请重新填写。"); }
  const enforcement = String(env.NODE_ENV || "").trim().toLowerCase() === "production"
    || ["1", "true", "yes", "on"].includes(String(env.LICENSE_ENFORCEMENT_ENABLED ?? env.LICENSE_ENFORCEMENT ?? "false").trim().toLowerCase()) ? "enforced" : "status_only";
  return { public_key: verifiedKey, issuer: config.issuer, audience: config.audience, server_url: server,
    timeout_ms: config.timeout_ms, clock_skew_sec: config.clock_skew_sec,
    api_key: "", api_key_configured: config.api_key_configured === true,
    credentials_readable: config.credentials_readable !== false, verifier_configured: Boolean(verifiedKey),
    source: config.source, locked: config.locked === true, updated_at: config.updated_at, warnings, enforcement };
}

export async function saveLicenseConfiguration(store: LicenseStore, input: unknown, { env = process.env }: { env?: LicenseEnvironment } = {}) {
  if (String(env.NODE_ENV || "").trim().toLowerCase() === "production") invalid("license_config_locked", "生产部署的授权验证配置由发行方配置，客户控制台不可修改。", 403);
  if (!object(input)) invalid("license_config_invalid", "授权配置请求必须为对象。");
  for (const key of Object.keys(input)) if (!fields.has(key)) invalid("license_config_invalid", `不支持的授权配置字段：${key}`);
  if (Object.hasOwn(input, "clear_api_key") && typeof input.clear_api_key !== "boolean") invalid("license_config_invalid", "clear_api_key 必须为布尔值。");
  if (Object.hasOwn(input, "api_key") && (typeof input.api_key !== "string" || input.api_key.length > 16384 || /[^\x21-\x7e]/.test(input.api_key))) invalid("license_config_invalid", "API 密钥必须是无空白或控制字符的有效字符串。");
  if (input.clear_api_key && input.api_key) invalid("license_config_invalid", "不能同时填写和清除 API 密钥。");
  const before = await readLicenseConfiguration(store, { env });
  const next = validate({ ...before, ...input });
  if (before.credentials_readable === false && !input.api_key && !input.clear_api_key) invalid("license_credentials_unreadable", "已有 API 密钥无法解密，必须重新填写或显式清除，原配置未修改。", 409);
  let oldUrl;
  try { oldUrl = normalizeLicenseServerUrl(before.server_url || ""); } catch { oldUrl = before.server_url; }
  if (next.server_url !== oldUrl && before.api_key_configured && !input.api_key && !input.clear_api_key) invalid("license_api_key_reentry_required", "更换授权服务 URL 时必须重新填写或清除 API 密钥，避免发送旧凭据到新地址。", 409);
  const apiKey = input.clear_api_key ? "" : input.api_key || before.api_key;
  const encrypted = apiKey ? sealSecret(apiKey, { env }) : null;
  if (apiKey && !encrypted) invalid("license_encryption_required", "缺少授权凭据加密密钥，配置未保存。", 409);
  const now = new Date().toISOString();
  const written = await store.transact(state => {
    state.settings ||= [];
    const index = state.settings.findIndex(row => row.key === LICENSE_CONFIGURATION_KEY);
    const current = index < 0 ? undefined : state.settings[index];
    if (JSON.stringify(current ?? null) !== before.record_snapshot) return false;
    const row = { id: current?.id || randomUUID(), key: LICENSE_CONFIGURATION_KEY,
      value: { ...next, api_key_enc: encrypted }, created_at: current?.created_at || now, updated_at: now };
    if (index < 0) state.settings.push(row); else state.settings[index] = row;
    return true;
  });
  if (!written) invalid("license_configuration_changed", "配置已被其他操作修改，请刷新后重试。", 409);
  return publicLicenseConfiguration(await readLicenseConfiguration(store, { env }), { env });
}

/** Internal verifier/HTTP adapter options; never return these to a client. */
export async function resolveLicenseConfiguration(store: LicenseStore, { env = process.env }: { env?: LicenseEnvironment } = {}): Promise<ResolvedLicenseConfiguration> {
  const config = await readLicenseConfiguration(store, { env });
  return { mode: licenseConfig(env).mode, publicKey: config.public_key, issuer: config.issuer, audience: config.audience,
    serverUrl: config.server_url, apiKey: config.api_key, timeoutMs: config.timeout_ms, clockSkewSec: config.clock_skew_sec,
    source: config.source, credentialsReadable: config.credentials_readable, recordSnapshot: config.record_snapshot,
    // Compare snapshots across activation/renewal without leaking credentials.
    revision: createHash("sha256").update(JSON.stringify(config)).digest("hex") };
}
