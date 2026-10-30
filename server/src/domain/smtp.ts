import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
type RecordValue = Record<string, unknown>;
type SmtpStore = Pick<BackendRepository, 'collection' | 'transact'>;
export interface SmtpConfig extends RecordValue { host: string; port: number; secure: boolean; username: string; password: string; password_enc: string | null; from: string; from_name: string; require_tls: boolean; timeout_ms: number; configured?: boolean }
export interface SmtpMessage { to?: unknown; subject?: unknown; text?: unknown; html?: unknown; replyTo?: unknown }
export interface SmtpTransportOptions {
  host: string; port: number; secure: boolean; requireTLS: boolean; connectionTimeout: number; greetingTimeout: number; socketTimeout: number;
  disableFileAccess: boolean; disableUrlAccess: boolean; tls: { rejectUnauthorized: boolean; servername: string }; auth?: { user: string; pass: string };
}
export interface SmtpTransport { sendMail(message: {from: string; to: string[]; subject: string; text: string; html?: string; replyTo?: string}): Promise<{rejected?: unknown; accepted?: unknown; messageId?: unknown}>; close(): void }
export interface SmtpDriver { createTransport(options: SmtpTransportOptions): SmtpTransport }
export interface SmtpSendOptions { timeoutMs?: unknown; nodemailer?: SmtpDriver | null; allowInsecureForTests?: boolean }
const runtimeRequire = createRequire(new URL('../../../src/package.json', import.meta.url));
// Unknown exceptions are only inspected for the existing classification fields.
const failure = (cause: unknown) => cause as { code?: unknown; responseCode?: unknown; message?: unknown } | null | undefined;
import { randomUUID } from "node:crypto";
import { openSecret, sealSecret } from "./integrations.js";
import { readFileSync } from "node:fs";
import { getSecret, secretFileCandidates } from "./secrets.js";

export const SMTP_SETTING_KEY = "smtp_config";
const LEGACY_KEYS = Object.freeze(["smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass", "smtp_from"] as const);
const object = (value: unknown): RecordValue => value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {};
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
// Whitespace can be part of a valid credential; endpoint normalization must
// never be applied to a password loaded from the form or encrypted storage.
const passwordText = (value: unknown) => typeof value === "string" ? value : "";
const bool = (value: unknown, fallback = false) => value === true || value === "true" || value === "1" ? true : value === false || value === "false" || value === "0" ? false : fallback;
const timeout = (value: unknown, fallback = 10000) => { const n = Number(value); return Number.isSafeInteger(n) && n >= 1000 && n <= 120000 ? n : fallback; };
const email = (value: unknown) => /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(String(value || "").trim());
const fromName = (value: unknown) => text(value).replace(/[\r\n]+/g, " ");
const mailbox = (name: string, address: string) => name ? `"${name.replace(/[\\"]/g, "\\$&")}" <${address}>` : address;

export class SmtpConfigError extends Error { constructor(public code: string, message: string, public status = 400) { super(message); this.code = code; this.status = status; } }
function rowsMap(rows: BackendRecord[]) { return new Map((Array.isArray(rows) ? rows : []).filter(row => row && typeof row.key === "string").map(row => [row.key, row])); }
function legacyValue(row: BackendRecord | undefined) { return row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? "" : row?.value == null ? "" : String(row.value); }
function envPassword(env: NodeJS.ProcessEnv) {
  if (passwordText(env.SMTP_PASS)) return env.SMTP_PASS!;
  for (const candidate of secretFileCandidates("SMTP_PASS", env)) {
    try {
      // Secret files may have one conventional terminal newline. Preserve all
      // other characters, including leading/trailing spaces in the password.
      const value = readFileSync(candidate, "utf8").replace(/\r?\n$/, "");
      if (value) return value;
    } catch {}
  }
  return "";
}
function envConfig(env: NodeJS.ProcessEnv): RecordValue { const read = (name: string) => text(getSecret(name, { env })); return { host: read("SMTP_HOST"), port: read("SMTP_PORT") || "587", secure: bool(env.SMTP_SECURE), username: read("SMTP_USER"), password: envPassword(env), from: read("SMTP_FROM"), from_name: read("SMTP_FROM_NAME"), require_tls: bool(env.SMTP_REQUIRE_TLS, true), timeout_ms: timeout(env.SMTP_TIMEOUT_MS) }; }

function validateConfig(input: unknown, previous: RecordValue = {}, { allowIncomplete = false } = {}): SmtpConfig {
  const value = { ...previous, ...object(input) }, host = text(value.host), port = Number(value.port ?? 587), secure = bool(value.secure), username = text(value.username), password = passwordText(value.password) || (text(value.password_enc) ? openSecret(value.password_enc) || "" : ""), from = text(value.from), senderName = fromName(value.from_name), requireTls = bool(value.require_tls, true);
  if ((!host && !allowIncomplete) || host.length > 253 || /[\s/@?#]/.test(host)) throw new SmtpConfigError("smtp_host_invalid", "SMTP 主机必须是主机名或 IP 地址");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new SmtpConfigError("smtp_port_invalid", "SMTP 端口必须是 1 到 65535 的整数");
  if ((!email(from) && !(allowIncomplete && !from))) throw new SmtpConfigError("smtp_from_invalid", "请填写有效的发件人邮箱地址");
  if (senderName.length > 80 || /[\u0000-\u001F\u007F]/.test(senderName)) throw new SmtpConfigError("smtp_from_name_invalid", "发件人名称不能包含控制字符，且最多 80 个字符");
  if (!allowIncomplete && username && !password) throw new SmtpConfigError("smtp_password_required", "填写 SMTP 用户名后必须配置密码");
  if (!allowIncomplete && !username && password) throw new SmtpConfigError("smtp_username_required", "配置 SMTP 密码时必须同时填写用户名");
  return { host, port, secure, username, password, password_enc: text(value.password_enc) || null, from, from_name: senderName, require_tls: secure ? false : requireTls, timeout_ms: timeout(value.timeout_ms) };
}

export function publicSmtpConfig(config: RecordValue = {}, updatedAt: unknown = null) {
  const credentialsReadable = !config.password_enc || Boolean(openSecret(config.password_enc));
  const configured = Boolean(config.host && config.from && credentialsReadable && (!config.username || config.password || config.password_enc));
  return { host: config.host || "", port: String(config.port || 587), secure: config.secure === true, username: config.username || "", from: config.from || "", from_name: fromName(config.from_name), require_tls: config.require_tls !== false, timeout_ms: config.timeout_ms || 10000, password: "", password_configured: Boolean(config.password_enc || config.password), credentials_readable: credentialsReadable, configured, enabled: configured, updated_at: updatedAt || config.updated_at || null };
}

async function migrateLegacy(store: SmtpStore, rows: BackendRecord[], env: NodeJS.ProcessEnv) {
  const map = rowsMap(rows); if (map.has(SMTP_SETTING_KEY) || !LEGACY_KEYS.some(key => map.has(key))) return null;
  const legacy = Object.fromEntries(LEGACY_KEYS.map(key => [key, legacyValue(map.get(key))])) as Record<typeof LEGACY_KEYS[number], string>;
  const password = legacy.smtp_pass.startsWith("v1.") ? openSecret(legacy.smtp_pass) || "" : legacy.smtp_pass;
  const encrypted = legacy.smtp_pass.startsWith("v1.") ? legacy.smtp_pass : password ? sealSecret(password) : null;
  if (password && !encrypted) throw new SmtpConfigError("smtp_encryption_required", "服务端加密密钥未配置，无法迁移 SMTP 密码", 503);
  const value = { host: legacy.smtp_host, port: legacy.smtp_port || "587", secure: bool(legacy.smtp_secure), username: legacy.smtp_user, password: "", password_enc: encrypted, from: legacy.smtp_from, from_name: "", require_tls: !bool(legacy.smtp_secure), timeout_ms: timeout(env.SMTP_TIMEOUT_MS) };
  await store.transact(state => { state.settings ||= []; if (state.settings.some(row => row.key === SMTP_SETTING_KEY)) return false; const now = new Date().toISOString(); state.settings = state.settings.filter(row => !(LEGACY_KEYS as readonly unknown[]).includes(row.key)); state.settings.push({ id: randomUUID(), key: SMTP_SETTING_KEY, value, created_at: now, updated_at: now }); return true; });
  return value;
}

export async function readSmtpConfig(store: SmtpStore, { env = process.env, migrate = true } = {}) {
  let rows = await store.collection("settings"), map = rowsMap(rows), row = map.get(SMTP_SETTING_KEY);
  if (!row && migrate) { const migrated = await migrateLegacy(store, rows, env); if (migrated) { rows = await store.collection("settings"); row = rowsMap(rows).get(SMTP_SETTING_KEY); } }
  const raw = row ? object(row.value) : envConfig(env), password = passwordText(raw.password) || (text(raw.password_enc) ? openSecret(raw.password_enc) || "" : "");
  // An unconfigured deployment must still be able to render the settings page.
  // Validate only once an operator has supplied the required endpoint/sender.
  const candidate = { ...raw, password, port: Number(raw.port ?? 587), secure: bool(raw.secure), require_tls: bool(raw.require_tls, true), timeout_ms: timeout(raw.timeout_ms) };
  const config = validateConfig(candidate, {}, { allowIncomplete: true });
  return { ...config, updated_at: row?.updated_at || null, configured: Boolean(config.host && config.from && (!config.username || config.password)) };
}

export async function saveSmtpConfig(store: SmtpStore, patch: unknown, { env = process.env } = {}) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new SmtpConfigError("smtp_config_invalid", "SMTP 配置必须是对象");
  const current = await readSmtpConfig(store, { env }), input = object(patch);
  if (Object.hasOwn(input, "password") && typeof input.password !== "string") throw new SmtpConfigError("smtp_password_invalid", "SMTP 密码必须是字符串");
  if (current.password_enc && !current.password && !passwordText(input.password) && input.clear_password !== true) throw new SmtpConfigError("smtp_credentials_unreadable", "SMTP 密码无法解密，请恢复部署密钥、重新填写密码或显式清除凭据", 409);
  // Never carry an existing password silently to a changed SMTP destination.
  const endpointChanged = (["host", "port", "username"] as const).some(key => Object.hasOwn(input, key) && String(input[key]).trim() !== String(current[key] ?? ""));
  if (endpointChanged && current.password && !passwordText(input.password) && input.clear_password !== true) throw new SmtpConfigError("smtp_credentials_required", "修改 SMTP 主机、端口或用户名时，请重新填写密码，或清除旧凭据");
  const next = validateConfig({ ...current, ...input, password_enc: current.password_enc, password: input.password === undefined || input.password === "" ? current.password : input.password }, {}, { allowIncomplete: true });
  if (input.clear_password === true && next.username) throw new SmtpConfigError("smtp_password_required", "清除 SMTP 密码前请先清空用户名");
  const password = input.clear_password === true ? "" : next.password, passwordEnc = password ? sealSecret(password) : null;
  if (next.username && !password) throw new SmtpConfigError("smtp_password_required", "填写 SMTP 用户名后必须配置密码");
  if (!next.username && password) throw new SmtpConfigError("smtp_username_required", "配置 SMTP 密码时必须同时填写用户名");
  if (password && !passwordEnc) throw new SmtpConfigError("smtp_encryption_required", "服务端加密密钥未配置，无法安全保存 SMTP 密码", 503);
  const value = { host: next.host, port: next.port, secure: next.secure, username: next.username, password: "", password_enc: passwordEnc, from: next.from, from_name: next.from_name, require_tls: next.require_tls, timeout_ms: next.timeout_ms }, now = new Date().toISOString();
  const row = await store.transact(state => { state.settings ||= []; const old = state.settings.find(row => row.key === SMTP_SETTING_KEY); const result = { id: old?.id || randomUUID(), key: SMTP_SETTING_KEY, value, created_at: old?.created_at || now, updated_at: now }; state.settings = state.settings.filter(row => !(LEGACY_KEYS as readonly unknown[]).includes(row.key) && row.key !== SMTP_SETTING_KEY); state.settings.push(result); return result; });
  return publicSmtpConfig({ ...next, password, password_enc: passwordEnc }, row.updated_at);
}

function classifyError(cause: unknown) { const error = failure(cause); const code = String(error?.code || "").toUpperCase(), response = Number(error?.responseCode); if (/TIMEOUT/.test(code)) return { code: "smtp_timeout", retryable: true }; if (["ECONNECTION", "ECONNREFUSED", "ECONNRESET", "EDNS", "EHOSTUNREACH", "ENETUNREACH"].includes(code)) return { code: "smtp_unreachable", retryable: true }; if (code === "EAUTH" || response === 535 || response === 534) return { code: "smtp_auth_failed", retryable: false }; if (code === "ETLS" || /CERT|TLS|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code) || /STARTTLS|TLS|certificate|self.signed/i.test(String(error?.message || ""))) return { code: "smtp_tls_failed", retryable: false }; if (response >= 500) return { code: "smtp_rejected", retryable: false }; if (response >= 400) return { code: "smtp_temporary_failure", retryable: true }; if (code === "MODULE_NOT_FOUND" || code === "ERR_MODULE_NOT_FOUND") return { code: "smtp_dependency_missing", retryable: false }; return { code: "smtp_send_failed", retryable: true }; }

export async function sendSmtpMail(configInput: unknown, { to, subject, text: bodyText, html, replyTo }: SmtpMessage = {}, { timeoutMs, nodemailer: injected = null, allowInsecureForTests = false }: SmtpSendOptions = {}) {
  let config; try { config = validateConfig(configInput); } catch (cause) { return { ok: false, status: "not_configured", error: (cause as SmtpConfigError).code || "smtp_config_invalid", retryable: false }; }
  const recipients = (Array.isArray(to) ? to : String(to || "").split(/[;,]/)).map(value => text(value)).filter(Boolean); if (!config.host || !config.from) return { ok: false, status: "not_configured", error: "smtp_not_configured", retryable: false }; if (!recipients.length || recipients.some(value => !email(value))) return { ok: false, status: "invalid", error: "smtp_recipient_invalid", retryable: false };
  let nodemailer = injected; try { if (!nodemailer) nodemailer = ((await import(pathToFileURL(runtimeRequire.resolve("nodemailer")).href)) as { default: SmtpDriver }).default; } catch (cause) { const classified = classifyError(cause); return { ok: false, status: "not_configured", error: classified.code, ...classified }; }
  const started = Date.now(), timeoutMsEffective = timeout(timeoutMs, config.timeout_ms); let transporter: SmtpTransport | undefined;
  try { transporter = nodemailer.createTransport({ host: config.host, port: config.port, secure: config.secure, requireTLS: config.secure ? false : config.require_tls, connectionTimeout: timeoutMsEffective, greetingTimeout: timeoutMsEffective, socketTimeout: timeoutMsEffective, disableFileAccess: true, disableUrlAccess: true, tls: { rejectUnauthorized: !(allowInsecureForTests && process.env.NODE_ENV === "test"), servername: config.host }, ...(config.username ? { auth: { user: config.username, pass: config.password } } : {}) }); const info = await transporter.sendMail({ from: mailbox(config.from_name, config.from), to: recipients, subject: String(subject || ""), text: String(bodyText || ""), ...(html ? { html: String(html) } : {}), ...(replyTo ? { replyTo: String(replyTo) } : {}) });
    const rejected = Array.isArray(info.rejected) ? info.rejected.length : 0;
    return { ok: rejected === 0, status: rejected ? "partial" : "accepted_by_smtp", error: rejected ? "smtp_partial_rejection" : null, accepted_count: Array.isArray(info.accepted) ? info.accepted.length : recipients.length, rejected_count: rejected, message_id: typeof info.messageId === "string" ? info.messageId.slice(0, 255) : null, latency_ms: Date.now() - started, retryable: false };
  } catch (cause) { const classified = classifyError(cause); return { ok: false, status: "failed", error: classified.code, ...classified, latency_ms: Date.now() - started }; } finally { try { transporter?.close(); } catch {} }
}

export async function testSmtpConfig(config: unknown, recipient: unknown, options: SmtpSendOptions = {}) { return sendSmtpMail(config, { to: recipient, subject: "Claude Gateway SMTP test", text: `SMTP test message sent at ${new Date().toISOString()}. Acceptance by the SMTP server confirms transport delivery only; it does not guarantee inbox placement.` }, options); }
