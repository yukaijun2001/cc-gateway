import type { ClientRecord, ClientDefaultsState, InstallTlsProfileOptions, NormalizedTlsProfile } from './client-defaults-contracts.js';
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseTlsProfileYaml, tlsProfileYamlFor, mergeTlsProfileYaml } from "./tls-profile-yaml.js";

export const SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID = "b469a7e8-0805-4bbf-a712-d3c60ee6f505";
export const SUPPLIED_CLAUDE_CODE_TLS_PROFILE_REVISION = 2;
export const CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE_ID = "d5825c1c-6fa9-40f8-b54c-0b185edcb0b4";
export const CLIPROXYAPI_OAUTH_TLS_PROFILE_ID = "eb3a84a7-74ea-4e7b-8d09-4567bbf4b97b";

export const TLS_PROFILE_ARRAY_FIELDS = Object.freeze([
  "cipher_suites",
  "curves",
  "point_formats",
  "signature_algorithms",
  "alpn_protocols",
  "supported_versions",
  "key_share_groups",
  "psk_modes",
  "extensions",
]);

const NUMERIC_ARRAY_FIELDS = new Set(TLS_PROFILE_ARRAY_FIELDS.filter((field) => field !== "alpn_protocols"));

export class TlsProfileInputError extends Error {
  declare readonly code: string;
  declare readonly status: number;
  constructor(message: string) {
    super(message);
    this.name = "TlsProfileInputError";
    this.code = "invalid_tls_profile";
    this.status = 400;
  }
}

function own(object: unknown, key: PropertyKey) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function normalizeArray(field: string, value: unknown): Array<string | number> {
  if (!Array.isArray(value)) throw new TlsProfileInputError(`${field} must be an array`);
  if (field === "alpn_protocols") {
    return value.map((entry) => {
      if (typeof entry !== "string" || !entry.trim()) throw new TlsProfileInputError(`${field} must contain non-empty strings`);
      return entry.trim();
    });
  }
  return value.map((entry) => {
    if (!Number.isSafeInteger(entry) || (entry as number) < 0 || (entry as number) > 65535) {
      throw new TlsProfileInputError(`${field} must contain 16-bit unsigned integers`);
    }
    return entry as number;
  });
}

export function ja3StringForProfile(profile: ClientRecord | null | undefined) {
  const values = (field: string) => normalizeArray(field, profile?.[field] ?? []);
  return [
    771,
    values("cipher_suites").join("-"),
    values("extensions").join("-"),
    values("curves").join("-"),
    values("point_formats").join("-"),
  ].join(",");
}

export function ja3ForProfile(profile: ClientRecord | null | undefined) {
  return createHash("md5").update(ja3StringForProfile(profile)).digest("hex");
}

/** Normalize only the fields exposed by the captured TLS profile editor. */
export function tlsProfileInput(value: unknown, current: unknown = null): NormalizedTlsProfile {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TlsProfileInputError("TLS profile payload must be an object");
  }
  let input = value as ClientRecord;
  const existing = (current && typeof current === "object" ? current : {}) as ClientRecord;
  let parsedYaml = null;
  if (own(input, "config_yaml")) {
    try {
      parsedYaml = parseTlsProfileYaml(input.config_yaml);
      input = { ...input, ...parsedYaml.fields };
    } catch (cause) {
      throw new TlsProfileInputError((cause as Error).message);
    }
  }
  const nameValue = own(input, "name") ? input.name : existing.name ?? "未命名 TLS";
  const name = typeof nameValue === "string" ? nameValue.trim() : "";
  if (!name) throw new TlsProfileInputError("name is required");

  const descriptionValue = own(input, "description") ? input.description : existing.description ?? null;
  if (descriptionValue !== null && typeof descriptionValue !== "string") {
    throw new TlsProfileInputError("description must be a string or null");
  }
  const enableGreaseValue = own(input, "enable_grease") ? input.enable_grease : existing.enable_grease ?? false;
  const defaultValue = own(input, "is_default") ? input.is_default : existing.is_default ?? false;
  if (typeof enableGreaseValue !== "boolean") throw new TlsProfileInputError("enable_grease must be a boolean");
  if (typeof defaultValue !== "boolean") throw new TlsProfileInputError("is_default must be a boolean");

  const normalized: ClientRecord = {
    name,
    description: descriptionValue === null ? null : descriptionValue.trim() || null,
    enable_grease: enableGreaseValue,
    is_default: defaultValue,
  };
  for (const field of TLS_PROFILE_ARRAY_FIELDS) {
    const value = own(input, field) ? input[field] : existing[field] ?? [];
    normalized[field] = normalizeArray(field, value);
  }
  normalized.ja3_string = ja3StringForProfile(normalized);
  normalized.ja3 = ja3ForProfile(normalized);
  if (parsedYaml) {
    Object.assign(normalized, parsedYaml.metadata);
    normalized.config_yaml = input.config_yaml;
  } else if (current && Object.keys(input).some((key) => ["name", "description", "enable_grease", ...TLS_PROFILE_ARRAY_FIELDS].includes(key))) {
    // Keep the YAML editor consistent when a caller uses the structured form
    // fields instead. A default-only PATCH leaves the original text untouched.
    normalized.config_yaml = mergeTlsProfileYaml(existing.config_yaml, normalized);
  }
  return normalized as NormalizedTlsProfile;
}

export function tlsProfileReferenceCount(profileId: unknown, disguiseTemplates: ClientRecord[] = []) {
  return disguiseTemplates.filter((template) => template?.tls_profile_id === profileId).length;
}

export function tlsProfileView(profile: ClientRecord, disguiseTemplates: ClientRecord[] = []) {
  const editable = tlsProfileInput({}, profile);
  return {
    ...profile,
    ...editable,
    is_builtin: profile?.is_builtin === true,
    ref_count: tlsProfileReferenceCount(profile?.id, disguiseTemplates),
    config_yaml: tlsProfileYamlFor({ ...profile, ...editable }),
  };
}

export const SUPPLIED_CLAUDE_CODE_TLS_PROFILE = Object.freeze({
  id: SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID,
  name: "claude-code 2.1.290 · darwin-arm64",
  description: "用户提供的 Claude Code 2.1.290 / Bun 1.4.3 / BoringSSL TLS 指纹（darwin-arm64）",
  source: "user_supplied",
  source_fixture: "fixtures/claude-code-2.1.290-tls-fingerprint.yaml",
  config_yaml: readFileSync(new URL("../../../src/fixtures/claude-code-2.1.290-tls-fingerprint.yaml", import.meta.url), "utf8"),
  seed_revision: SUPPLIED_CLAUDE_CODE_TLS_PROFILE_REVISION,
  enable_grease: false,
  cipher_suites: Object.freeze([4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392, 49161, 49171, 49162, 49172, 156, 157, 47, 53]),
  curves: Object.freeze([4588, 29, 23, 24]),
  point_formats: Object.freeze([0]),
  signature_algorithms: Object.freeze([1027, 2052, 1025, 1283, 2053, 1281, 2054, 1537, 513]),
  alpn_protocols: Object.freeze(["http/1.1"]),
  supported_versions: Object.freeze([772, 771]),
  key_share_groups: Object.freeze([4588, 29]),
  psk_modes: Object.freeze([1]),
  extensions: Object.freeze([0, 23, 65281, 10, 11, 35, 16, 5, 13, 18, 51, 45, 43]),
  ja3: "1523504b38f0fae0d881d4b6554aac1b",
  ja3n: "e6759247183ca29ba372be81846a29b6",
  ja4: "t13d1713h1_5b57614c22b0_92b258c289ac_6d6fc2fdd15f",
  ja3_string: "771,4865-4866-4867-49195-49199-49196-49200-52393-52392-49161-49171-49162-49172-156-157-47-53,0-23-65281-10-11-35-16-5-13-18-51-45-43,4588-29-23-24,0",
  ja3n_string: "771,47-53-156-157-4865-4866-4867-49161-49162-49171-49172-49195-49196-49199-49200-52392-52393,0-5-10-11-13-16-18-23-35-43-45-51-65281,23-24-29-4588,0",
  client: Object.freeze({
    name: "claude-code",
    version: "2.1.290",
    runtime: "Bun 1.4.3",
    node: "v26.3.0",
    platform: "darwin-arm64",
    tls_library: "BoringSSL",
  }),
  client_hello: Object.freeze({
    length: 1496,
    handshake_length: 1487,
    record_version: "0x0303",
    supported_versions: Object.freeze(["0x0304", "0x0303"]),
    negotiated_hint: "TLS 1.3",
    session_id_length: 32,
    cipher_count: 17,
    extension_count: 13,
    alpn: Object.freeze(["http/1.1"]),
    sni: true,
    grease: false,
  }),
  supported_group_details: Object.freeze([
    Object.freeze({ id: "0x11ec", name: "X25519MLKEM768" }),
    Object.freeze({ id: "0x001d", name: "x25519" }),
    Object.freeze({ id: "0x0017", name: "secp256r1" }),
    Object.freeze({ id: "0x0018", name: "secp384r1" }),
  ]),
  key_share_details: Object.freeze([
    Object.freeze({ group: "0x11ec", name: "X25519MLKEM768", length: 1216 }),
    Object.freeze({ group: "0x001d", name: "x25519", length: 32 }),
  ]),
  is_default: true,
  is_builtin: false,
});

export function installSuppliedClaudeCodeTlsProfile(input: unknown, {
  templateId,
  timestamp = new Date().toISOString(),
  preserveExistingDefault = false,
}: InstallTlsProfileOptions = {}) {
  if (!input || typeof input !== "object") throw new TypeError("state is required");
  const state = input as ClientDefaultsState;
  if (!Array.isArray(state.tlsProfiles)) state.tlsProfiles = [];
  if (!Array.isArray(state.disguiseTemplates)) state.disguiseTemplates = [];
  const existing = state.tlsProfiles.find((profile) => profile.id === SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID);
  if (existing) {
    const legacy = String(existing.source_fixture || "").includes("2.1.280")
      || String((existing.client as ClientRecord | null | undefined)?.version || "") === "2.1.280"
      || Number(existing.seed_revision || 0) < SUPPLIED_CLAUDE_CODE_TLS_PROFILE_REVISION;
    if (legacy) {
      Object.assign(existing, structuredClone(SUPPLIED_CLAUDE_CODE_TLS_PROFILE), {
        id: SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID,
        is_default: existing.is_default === true,
        is_builtin: existing.is_builtin === true,
        created_at: existing.created_at,
        updated_at: timestamp,
      });
    } else if (typeof existing.config_yaml !== "string" || !existing.config_yaml.trim()) {
      existing.config_yaml = mergeTlsProfileYaml(SUPPLIED_CLAUDE_CODE_TLS_PROFILE.config_yaml, existing);
    }
    return { installed: false, bound: false, profile: existing };
  }

  const hasDefault = state.tlsProfiles.some((profile) => profile.is_default === true);
  const profile = {
    ...structuredClone(SUPPLIED_CLAUDE_CODE_TLS_PROFILE),
    is_default: preserveExistingDefault ? !hasDefault : true,
    created_at: timestamp,
    updated_at: timestamp,
  };
  if (!preserveExistingDefault) {
    for (const existingProfile of state.tlsProfiles) existingProfile.is_default = false;
  }
  state.tlsProfiles.push(profile);

  let bound = false;
  const template = templateId ? state.disguiseTemplates.find((item) => item.id === templateId) : null;
  if (template && !template.tls_profile_id) {
    template.tls_profile_id = profile.id;
    template.updated_at = timestamp;
    bound = true;
  }
  return { installed: true, bound, profile };
}

// Fail fast if the stored editor arrays ever drift from the supplied JA3.
if (ja3ForProfile(SUPPLIED_CLAUDE_CODE_TLS_PROFILE) !== SUPPLIED_CLAUDE_CODE_TLS_PROFILE.ja3) {
  throw new Error("Supplied Claude Code TLS profile does not match its JA3 hash");
}

function bundledTlsProfile(id: string, name: string, description: string, fixture: string, ja3: string, fields: ClientRecord) {
  const yaml = readFileSync(new URL(`../../../src/fixtures/${fixture}`, import.meta.url), "utf8");
  return Object.freeze({
    id,
    name,
    description,
    source: "cliproxyapi",
    profile_label: "CLIProxyAPI",
    source_fixture: `fixtures/${fixture}`,
    config_yaml: yaml,
    seed_revision: 1,
    enable_grease: false,
    is_default: false,
    is_builtin: true,
    ja3,
    ja3_string: ja3StringForProfile(fields),
    ...fields,
  });
}

const sharedCipherSuites = Object.freeze([4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392, 49161, 49171, 49162, 49172, 156, 157, 47, 53]);
const sharedSignatures = Object.freeze([1027, 2052, 1025, 1283, 2053, 1281, 2054, 1537, 513]);

export const CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE = bundledTlsProfile(
  CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE_ID,
  "CLIProxyAPI · claude-code-cli 2.1.220",
  "CLIProxyAPI 推理 ClientHello：HTTP/1.1、ALPN http/1.1、X25519、padding。标签 CLIProxyAPI。",
  "cliproxyapi-claude-code-2.1.220-tls-fingerprint.yaml",
  "d871d02cecbde59abbf8f4806134addf",
  {
    cipher_suites: sharedCipherSuites,
    curves: Object.freeze([29, 23, 24]),
    point_formats: Object.freeze([0]),
    signature_algorithms: sharedSignatures,
    alpn_protocols: Object.freeze(["http/1.1"]),
    supported_versions: Object.freeze([772, 771]),
    key_share_groups: Object.freeze([29]),
    psk_modes: Object.freeze([1]),
    extensions: Object.freeze([0, 23, 65281, 10, 11, 35, 16, 5, 13, 18, 51, 45, 43, 21]),
  },
);

export const CLIPROXYAPI_OAUTH_TLS_PROFILE = bundledTlsProfile(
  CLIPROXYAPI_OAUTH_TLS_PROFILE_ID,
  "CLIProxyAPI · OAuth compact",
  "CLIProxyAPI OAuth 控制面 ClientHello：无 ALPN，HTTP/1.1。仅上号/刷新使用。标签 CLIProxyAPI。",
  "cliproxyapi-oauth-compact-tls-fingerprint.yaml",
  "203503b7023848ab87b9836c336b8e81",
  {
    cipher_suites: sharedCipherSuites,
    curves: Object.freeze([29, 23, 24]),
    point_formats: Object.freeze([0]),
    signature_algorithms: sharedSignatures,
    alpn_protocols: Object.freeze([]),
    supported_versions: Object.freeze([772, 771]),
    key_share_groups: Object.freeze([29]),
    psk_modes: Object.freeze([1]),
    extensions: Object.freeze([0, 23, 65281, 10, 11, 35, 13, 51, 45, 43]),
  },
);

function installNamedTlsProfile(state: ClientDefaultsState, profile: ClientRecord, timestamp: string) {
  const existing = state.tlsProfiles.find((row) => row.id === profile.id);
  if (existing) {
    if (typeof existing.config_yaml !== "string" || !existing.config_yaml.trim()) existing.config_yaml = profile.config_yaml;
    existing.profile_label = "CLIProxyAPI";
    existing.is_builtin = true;
    return existing;
  }
  const row: ClientRecord = { ...structuredClone(profile), created_at: timestamp, updated_at: timestamp };
  state.tlsProfiles.push(row);
  return row;
}

export function installCliproxyApiTlsProfiles(input: unknown, { templateId, timestamp = new Date().toISOString() }: InstallTlsProfileOptions = {}) {
  if (!input || typeof input !== "object") throw new TypeError("state is required");
  const state = input as ClientDefaultsState;
  if (!Array.isArray(state.tlsProfiles)) state.tlsProfiles = [];
  const inference = installNamedTlsProfile(state, CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE, timestamp);
  const oauth = installNamedTlsProfile(state, CLIPROXYAPI_OAUTH_TLS_PROFILE, timestamp);
  const template = templateId && Array.isArray(state.disguiseTemplates)
    ? state.disguiseTemplates.find((row) => row.id === templateId)
    : null;
  if (template && !template.tls_profile_id) {
    template.tls_profile_id = inference.id;
    template.updated_at = timestamp;
  }
  return { inference, oauth };
}

if (ja3ForProfile(CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE) !== CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE.ja3) {
  throw new Error("CLIProxyAPI Claude Code TLS profile does not match its JA3 hash");
}
if (ja3ForProfile(CLIPROXYAPI_OAUTH_TLS_PROFILE) !== CLIPROXYAPI_OAUTH_TLS_PROFILE.ja3) {
  throw new Error("CLIProxyAPI OAuth TLS profile does not match its JA3 hash");
}
