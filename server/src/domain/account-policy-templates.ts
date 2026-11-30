import { DEFAULT_CONTEXT_GUARD, normalizeContextGuard, type ContextGuardOptions } from "./context-guard.js";

// The policy editor in the shipped target bundle owns these defaults.  Keep
// them in one small module so the HTTP catalog and account-import seam use the
// same shape instead of the retired { rules: {} } placeholder. Coordinates:
// Qr: 167-J4.js:41; La: 169-hx.js:241; xy: 152-tu.js:1470;
// zd: 170-zd.js:1; editor body: 298-ute.js:39-48.
const SYSTEM_REWRITE_RULES = [
  {
    name: "OpenCode Git",
    regex: true,
    find: "(^[\\t ]*Is directory a git repo:[\\t ]*)yes([\\t ]*\\r?$)",
    flags: "gm",
    replace: "$1true $2",
  },
  {
    name: "OpenClaw reply",
    find: "first token `[[reply_to_current]]`",
    replace: "first token is formed by concatenating `[[`, `reply_to_current`, and `]]`",
  },
].map((rule) => JSON.stringify(rule)).join("\n");

export const DEFAULT_ACCOUNT_POLICY = Object.freeze({
  account_type: "max",
  weight: 10,
  max_rpm: 60,
  max_tpm: 8_000_000,
  max_concurrent: 5,
  max_sessions: 100,
  session_ttl_seconds: 3600,
  request_timeout_seconds: 0,
  cooldown_seconds: 60,
  max_retries: 2,
  max_daily_req: 0,
  max_daily_tok: 0,
  max_daily_cost: 0,
});

export const ACCOUNT_POLICY_FIELDS = Object.freeze(Object.keys(DEFAULT_ACCOUNT_POLICY));

const promptEnv = Object.fromEntries([
  "CWD", "PLATFORM", "SHELL", "OS_VERSION", "MODEL_MARKETING", "MODEL_ID",
  "CUTOFF", "MEMORY_DIR", "IS_GIT_REPO",
].map((key) => [key, { mode: "passthrough", value: null }]));

export const DEFAULT_ACCOUNT_OPTIONS = Object.freeze({
  validate: {
    body: true, shape: true, shapeAutoComplete: true, aggressiveDisguise: true,
    forceDisguiseNonCC: false, normalizeTemperature: true, model: true, fastMode: true,
  },
  clean: {
    ccHeaders: true, passthroughHeaders: false, ccBetaFlags: true, systemText: true,
    metadata: true, thinkingHistoryPolicy: "preserve", toolUseTrailing: true,
    capCacheControl: true, forceCacheTtl5m: false, passthroughMaxTokens: true,
    normalizeSystemToBlocks: true, canonicalizeNonCCTools: false,
    systemRewriteEnabled: true, systemRewriteRules: SYSTEM_REWRITE_RULES,
    thirdPartyAppCompat: false, thirdPartyToolNameRewrite: true,
    convertOpenAIFunctionTools: true,
    blockedAnthropicBetaFlags: ["redact-thinking-2026-02-12", "server-side-fallback-2026-06-01"],
  },
  override: {
    userAgent: { mode: "omit", value: null },
    anthropicVersion: { mode: "omit", value: null },
    anthropicBeta: { mode: "omit", value: null },
    extraHeaders: {},
  },
  promptOverride: { tools: false, systemBlocks: false },
  promptEnv,
  events: { emitTengu: true },
  pool: { ignoreAccountErrorCooldown: false, heartbeatShortcut: true },
  billing: { accountSwitchCacheCredit: false, minCacheCreationTokens: 10_000, maxCreditTokens: null, maxCreditsPerSwitch: 1 },
  canonicalCcMessages: true,
  contextGuard: { enabled: true, mode: 'auto', limitTokens: 200_000, targetTokens: 160_000 },
});

// New templates/accounts opt in; missing fields on persisted accounts retain
// their historical behavior rather than silently rewriting live requests.
export const DEFAULT_POLICY_TEMPLATE_OPTIONS = Object.freeze({
  ...structuredClone(DEFAULT_ACCOUNT_OPTIONS),
  clean: { ...structuredClone(DEFAULT_ACCOUNT_OPTIONS.clean), forceCacheTtl5m: true },
});

type OptionsRecord = Record<string, unknown>;
/** Defaults do not validate caller-supplied extension values. Only fields the
 * original normalizer explicitly rewrites have a more specific output type. */
export interface NormalizedAccountOptions extends OptionsRecord {
  validate: OptionsRecord;
  clean: OptionsRecord & { blockedAnthropicBetaFlags: string[] };
  override: OptionsRecord & {
    userAgent: OptionsRecord;
    anthropicVersion: OptionsRecord;
    anthropicBeta: OptionsRecord;
    extraHeaders: OptionsRecord;
  };
  promptOverride: { tools: boolean; systemBlocks: boolean };
  promptEnv: Record<string, { mode: string; value: null }>;
  events: OptionsRecord;
  pool: OptionsRecord;
  billing: OptionsRecord;
  canonicalCcMessages: boolean;
  contextGuard: ContextGuardOptions;
}
const isObject = (value: unknown): value is OptionsRecord => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = <T>(value: T): T => structuredClone(value);
const objectOrEmpty = (value: unknown): OptionsRecord => isObject(value) ? value : {};

// This mirrors zd() in source/parts/170-zd.js.  In particular, promptEnv and
// promptOverride are intentionally reset rather than accepted from the API.
export function normalizeAccountOptions(value: unknown, defaults = DEFAULT_ACCOUNT_OPTIONS): NormalizedAccountOptions {
  const input = objectOrEmpty(value);
  const validate = objectOrEmpty(input.validate);
  const clean = objectOrEmpty(input.clean);
  const override = objectOrEmpty(input.override);
  const events = objectOrEmpty(input.events);
  const pool = objectOrEmpty(input.pool);
  const billing = objectOrEmpty(input.billing);
  const flags = Array.isArray(clean.blockedAnthropicBetaFlags)
    ? [...new Set(clean.blockedAnthropicBetaFlags.filter((item) => typeof item === "string").map((item) => item.trim()).filter((item) => item.length <= 128 && /^[A-Za-z0-9._-]+$/.test(item)))].slice(0, 64)
    : clone(defaults.clean.blockedAnthropicBetaFlags);
  return {
    ...clone(defaults), ...input,
    validate: { ...clone(defaults.validate), ...validate },
    clean: { ...clone(defaults.clean), ...clean, blockedAnthropicBetaFlags: flags },
    override: {
      ...clone(defaults.override), ...override,
      userAgent: { ...clone(defaults.override.userAgent), ...objectOrEmpty(override.userAgent) },
      anthropicVersion: { ...clone(defaults.override.anthropicVersion), ...objectOrEmpty(override.anthropicVersion) },
      anthropicBeta: { ...clone(defaults.override.anthropicBeta), ...objectOrEmpty(override.anthropicBeta) },
      extraHeaders: { ...clone(defaults.override.extraHeaders), ...objectOrEmpty(override.extraHeaders) },
    },
    promptOverride: { tools: false, systemBlocks: false },
    promptEnv: clone(promptEnv),
    events: { ...clone(defaults.events), ...events },
    pool: { ...clone(defaults.pool), ...pool },
    billing: { ...clone(defaults.billing), ...billing },
    canonicalCcMessages: typeof input.canonicalCcMessages === "boolean" ? input.canonicalCcMessages : defaults.canonicalCcMessages,
    contextGuard: normalizeContextGuard({ ...clone(defaults.contextGuard ?? DEFAULT_CONTEXT_GUARD), ...objectOrEmpty(input.contextGuard) }),
  };
}

export function normalizeAccountPolicy(value: unknown): OptionsRecord {
  const input = objectOrEmpty(value);
  return { ...clone(DEFAULT_ACCOUNT_POLICY), ...input, request_timeout_seconds: accountRequestTimeoutSeconds(input.request_timeout_seconds) };
}

export const MAX_REQUEST_TIMEOUT_SECONDS = 2_147_483;

export function accountRequestTimeoutSeconds(value: unknown, strict = false): number {
  if (value === undefined || value === null || value === '') return 0;
  const seconds = typeof value === 'number' || typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (Number.isSafeInteger(seconds) && seconds >= 0 && seconds <= MAX_REQUEST_TIMEOUT_SECONDS) return seconds;
  if (strict) throw Object.assign(new Error(`推理请求总时限必须是 0–${MAX_REQUEST_TIMEOUT_SECONDS} 的整数秒，0 表示不限总时长`), { status: 400, statusCode: 400, code: 'invalid_request_timeout_seconds', expose: true });
  return 0;
}

export function policyTemplateView(template: OptionsRecord, { summary = false }: { summary?: boolean } = {}) {
  const row = { ...template };
  delete row.rules;
  if (summary) {
    delete row.policy;
    delete row.account_options;
    return row;
  }
  return {
    ...row,
    policy: normalizeAccountPolicy(row.policy),
    account_options: normalizeAccountOptions(row.account_options),
  };
}

export function templateInput(body: OptionsRecord = {}, existing: OptionsRecord = {}) {
  const fields = ["name", "description", "group_ids", "policy", "account_options"];
  const next: OptionsRecord = { ...existing, ...Object.fromEntries(fields.filter((key) => Object.hasOwn(body, key)).map((key) => [key, body[key]])) };
  delete next.rules;
  accountRequestTimeoutSeconds(objectOrEmpty(next.policy).request_timeout_seconds, true);
  return {
    ...next,
    name: String(next.name ?? "未命名策略"),
    description: next.description ?? null,
    group_ids: Array.isArray(next.group_ids) ? next.group_ids.map(String) : [],
    policy: normalizeAccountPolicy(next.policy),
    account_options: normalizeAccountOptions(next.account_options, Object.keys(existing).length ? DEFAULT_ACCOUNT_OPTIONS : DEFAULT_POLICY_TEMPLATE_OPTIONS),
    is_default: Boolean(next.is_default),
  };
}

