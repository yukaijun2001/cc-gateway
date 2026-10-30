import { createRequire } from 'node:module';
import type { ClientRecord, ParsedTlsYaml } from './client-defaults-contracts.js';
// Resolve the already-installed YAML dependency from its original package.
const requireLegacy = createRequire(new URL('../../../src/package.json', import.meta.url));
const { load, dump, JSON_SCHEMA } = requireLegacy('js-yaml') as {
  load(source: string, options: { schema: unknown }): unknown;
  dump(value: unknown, options: { schema: unknown; lineWidth: number; noRefs: boolean }): string;
  JSON_SCHEMA: unknown;
};

export const TLS_YAML_ARRAY_FIELDS = Object.freeze([
  "cipher_suites", "curves", "point_formats", "signature_algorithms",
  "alpn_protocols", "supported_versions", "key_share_groups", "psk_modes", "extensions",
]);
const own = (value: unknown, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key);
const mapping = (value: unknown): value is ClientRecord => value !== null && typeof value === "object" && !Array.isArray(value);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const MAX_YAML_LENGTH = 256 * 1024;

function validateTree(value: unknown, ancestors = new Set<object>(), budget = { nodes: 0 }, depth = 0): void {
  if (++budget.nodes > 10000 || depth > 64) throw new Error("YAML 配置过于复杂");
  if (!value || typeof value !== "object") return;
  if (ancestors.has(value)) throw new Error("YAML 配置不能包含循环引用");
  ancestors.add(value);
  for (const child of Object.values(value)) validateTree(child, ancestors, budget, depth + 1);
  ancestors.delete(value);
}

function unsigned16(value: unknown, field: string): number {
  const entry = mapping(value) ? value.id ?? value.group : value;
  const number = typeof entry === "string" && /^(?:0x[0-9a-f]+|\d+)$/i.test(entry.trim()) ? Number(entry) : entry;
  if (!Number.isSafeInteger(number) || (number as number) < 0 || (number as number) > 65535) {
    throw new Error(`${field} 必须包含 0–65535 范围内的整数或十六进制 ID`);
  }
  return number as number;
}

const PATHS: Record<string, Array<[string] | [string, string]>> = {
  cipher_suites: [["cipher_suites"]],
  curves: [["curves"], ["supported_groups"]],
  point_formats: [["point_formats"], ["ec_point_formats"]],
  signature_algorithms: [["signature_algorithms"]],
  alpn_protocols: [["alpn_protocols"], ["client_hello", "alpn"]],
  supported_versions: [["supported_versions"], ["client_hello", "supported_versions"]],
  key_share_groups: [["key_share_groups"], ["key_share"]],
  psk_modes: [["psk_modes"], ["client_hello", "psk_modes"]],
  extensions: [["extensions"]],
  enable_grease: [["enable_grease"], ["client_hello", "grease"]],
};
function fieldPath(document: ClientRecord, field: string): [string] | [string, string] {
  return (PATHS[field] ?? [[field] as [string]]).find((path) => path.length === 1
    ? own(document, path[0])
    : mapping(document[path[0]]) && own(document[path[0]], path[1])) ?? [field];
}
const readPath = (document: ClientRecord, path: string[]): unknown => path.reduce<unknown>((value, key) => (value as ClientRecord | null | undefined)?.[key], document);

export function parseTlsProfileYaml(text: unknown): ParsedTlsYaml {
  if (typeof text !== "string" || !text.trim()) throw new Error("请填写 YAML 配置");
  if (text.length > MAX_YAML_LENGTH) throw new Error("YAML 配置不能超过 256 KiB");
  let document;
  try {
    document = load(text, { schema: JSON_SCHEMA });
  } catch (cause) {
    throw new Error(`YAML 格式错误：${(cause as { reason?: unknown; message?: unknown }).reason ?? (cause as { message?: unknown }).message}`);
  }
  if (!mapping(document)) throw new Error("YAML 配置的根节点必须是对象");
  validateTree(document);

  // Keep the captured parser's commented single-line array input compatible.
  for (const line of text.split(/\r?\n/)) {
    const comment = line.match(/^\s*#+\s*(\w+):\s*(.+)$/);
    if (!comment || own(document, comment[1]!) || !TLS_YAML_ARRAY_FIELDS.includes(comment[1]!)) continue;
    try { document[comment[1]!] = load(comment[2]!, { schema: JSON_SCHEMA }); } catch {}
  }
  const fields: ClientRecord = {};
  for (const field of ["name", "description"]) {
    if (!own(document, field)) continue;
    const value = document[field];
    if (field === "description" && value === null) fields[field] = null;
    else if (typeof value !== "string" || (field === "name" && !value.trim())) throw new Error(`${field} 必须是${field === "name" ? "非空" : ""}字符串`);
    else fields[field] = value;
  }
  const grease = readPath(document, fieldPath(document, "enable_grease"));
  if (grease !== undefined) {
    if (typeof grease !== "boolean") throw new Error("enable_grease 必须是 true 或 false");
    fields.enable_grease = grease;
  }
  for (const field of TLS_YAML_ARRAY_FIELDS) {
    const value = readPath(document, fieldPath(document, field));
    if (value === undefined) continue;
    if (!Array.isArray(value)) throw new Error(`${field} 必须是数组`);
    fields[field] = value.map((entry) => {
      if (field !== "alpn_protocols") return unsigned16(entry, field);
      if (typeof entry !== "string" || !entry.trim()) throw new Error("alpn_protocols 必须包含非空字符串");
      return entry.trim();
    });
  }
  if (!Object.keys(fields).length && !mapping(document.client) && !mapping(document.fingerprint)) {
    throw new Error("YAML 中未找到 TLS 配置字段");
  }
  const metadata: ClientRecord = {};
  for (const key of ["client", "client_hello"]) {
    if (own(document, key)) {
      if (!mapping(document[key])) throw new Error(`${key} 必须是对象`);
      metadata[key] = document[key];
    }
  }
  if (Array.isArray(document.supported_groups)) metadata.supported_group_details = document.supported_groups;
  if (Array.isArray(document.key_share)) metadata.key_share_details = document.key_share;
  for (const key of ["ja3n", "ja4"]) {
    if (mapping(document.fingerprint) && own(document.fingerprint, key)) {
      if (typeof document.fingerprint[key] !== "string") throw new Error(`fingerprint.${key} 必须是字符串`);
      metadata[key] = document.fingerprint[key];
    }
  }
  if (typeof document.ja3n_string === "string") metadata.ja3n_string = document.ja3n_string;
  return { fields, metadata, document };
}

export function tlsProfileYamlFor(profile: ClientRecord) {
  if (typeof profile.config_yaml === "string" && profile.config_yaml.trim()) return profile.config_yaml;
  const document: ClientRecord = {
    name: profile.name ?? "未命名 TLS",
    description: profile.description ?? null,
    enable_grease: profile.enable_grease ?? false,
  };
  for (const field of TLS_YAML_ARRAY_FIELDS) document[field] = profile[field] ?? [];
  return dump(document, { schema: JSON_SCHEMA, lineWidth: -1, noRefs: true });
}

/** Keep exact text for YAML edits; only re-serialize when form fields changed. */
export function mergeTlsProfileYaml(text: unknown, profile: ClientRecord) {
  if (!(text as string | null | undefined)?.trim()) return tlsProfileYamlFor(profile);
  const parsed = parseTlsProfileYaml(text);
  let changed = false;
  for (const field of ["name", "description", "enable_grease", ...TLS_YAML_ARRAY_FIELDS]) {
    if (!own(profile, field)) continue;
    // A capture may not include a display name/description. Do not insert one
    // unless the caller explicitly changed a value represented in its YAML.
    if (!own(parsed.fields, field) && !TLS_YAML_ARRAY_FIELDS.includes(field)) continue;
    if (same(parsed.fields[field], profile[field])) continue;
    if (!own(parsed.fields, field) && Array.isArray(profile[field]) && !(profile[field] as unknown[]).length) continue;
    const path = fieldPath(parsed.document, field);
    const parent = path.length === 1 ? parsed.document : parsed.document[path[0]] as ClientRecord;
    const key = path.at(-1)!;
    const previous = parent[key];
    parent[key] = Array.isArray(profile[field]) && Array.isArray(previous) && previous.some(mapping)
      ? (profile[field] as unknown[]).map((id) => previous.find((entry) => unsigned16(entry, field) === id) ?? id)
      : profile[field];
    changed = true;
  }
  return changed ? dump(parsed.document, { schema: JSON_SCHEMA, lineWidth: -1, noRefs: true }) : text as string;
}
