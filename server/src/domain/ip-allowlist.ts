import { isIP } from "node:net";

const IPV4_RE = /^(\d{1,3})(?:\.(\d{1,3})){3}$/;
const IPV4_PORT_RE = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/;
const HEX_GROUP_RE = /^[0-9a-f]{1,4}$/i;

function parseIpv4(value: string) {
  if (!IPV4_RE.test(value)) return null;
  const parts = value.split(".").map(Number);
  if (parts.some((part) => part > 255)) return null;
  return parts.reduce((total, part) => (total << 8n) + BigInt(part), 0n);
}

function parseIpv6(value: string) {
  const source = value;
  const halves = source.split("::");
  if (halves.length > 2) return null;
  let left: string[] | null = halves[0] ? halves[0].split(":") : [];
  let right: string[] | null = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const expandIpv4 = (groups: string[]) => {
    const last = groups.at(-1);
    if (!last || !last.includes(".")) return groups;
    const ipv4 = parseIpv4(last);
    if (ipv4 == null) return null;
    groups.splice(-1, 1, ((ipv4 >> 16n) & 0xffffn).toString(16), (ipv4 & 0xffffn).toString(16));
    return groups;
  };
  left = expandIpv4(left);
  right = expandIpv4(right);
  if (!left || !right) return null;
  const total = left.length + right.length;
  let groups;
  if (halves.length === 2) {
    const missing = 8 - total;
    if (missing < 0) return null;
    groups = [...left, ...Array(missing).fill("0"), ...right];
  } else {
    if (total !== 8) return null;
    groups = left;
  }
  if (groups.length !== 8 || groups.some((group) => !HEX_GROUP_RE.test(group))) return null;
  return groups.reduce((totalValue, group) => (totalValue << 16n) + BigInt(`0x${group}`), 0n);
}

function parseAddress(value: string) {
  const version = isIP(value);
  if (version === 4) {
    const number = parseIpv4(value);
    return number == null ? null : { version, number };
  }
  if (version === 6) {
    const number = parseIpv6(value);
    return number == null ? null : { version, number };
  }
  return null;
}

function ipv4String(number: bigint) {
  return [24n, 16n, 8n, 0n].map((shift) => Number((number >> shift) & 0xffn)).join(".");
}

function ipv6String(number: bigint) {
  const groups = Array.from({ length: 8 }, (_, index) => Number((number >> BigInt((7 - index) * 16)) & 0xffffn).toString(16));
  let bestStart = -1;
  let bestLength = 0;
  for (let index = 0; index < groups.length;) {
    if (groups[index] !== "0") { index += 1; continue; }
    let end = index;
    while (end < groups.length && groups[end] === "0") end += 1;
    const length = end - index;
    if (length > bestLength && length >= 2) { bestStart = index; bestLength = length; }
    index = end;
  }
  if (bestStart < 0) return groups.join(":");
  const before = groups.slice(0, bestStart).join(":");
  const after = groups.slice(bestStart + bestLength).join(":");
  return `${before}::${after}`;
}

/**
 * Return a stable host form for a socket/X-Forwarded-For value. IPv4-mapped
 * IPv6 addresses are represented as IPv4 so allowlists authored in either
 * notation compare against the same client.
 */
export function normalizeIp(value: unknown) {
  let source = String(value ?? "").trim();
  if (!source) return "";
  if (source.startsWith("[")) {
    const close = source.indexOf("]");
    if (close < 2) return "";
    const suffix = source.slice(close + 1);
    if (suffix && !/^:\d+$/.test(suffix)) return "";
    source = source.slice(1, close);
  } else {
    const withPort = IPV4_PORT_RE.exec(source);
    if (withPort) source = withPort[1]!;
  }
  source = source.split("%")[0]!;
  if (source.includes("/")) return "";
  const parsed = parseAddress(source);
  if (!parsed) return "";
  if (parsed.version === 4) return ipv4String(parsed.number);
  const mappedPrefix = parsed.number >> 32n;
  if (mappedPrefix === 0xffffn) return ipv4String(parsed.number & 0xffffffffn);
  return ipv6String(parsed.number);
}

export function parseCidr(value: unknown) {
  const rule = String(value ?? "").trim();
  if (!rule) return null;
  const pieces = rule.split("/");
  if (pieces.length > 2) return null;
  const parsed = parseAddress(pieces[0]!);
  if (!parsed) return null;
  const prefix = pieces.length === 2 ? Number(pieces[1]) : parsed.version === 4 ? 32 : 128;
  const width = parsed.version === 4 ? 32 : 128;
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > width) return null;
  const hostBits = BigInt(width - prefix);
  const mask = hostBits === BigInt(width) ? 0n : ((1n << BigInt(width)) - 1n) ^ ((1n << hostBits) - 1n);
  return { version: parsed.version, prefix, number: parsed.number & mask };
}

export function ipInCidr(ip: unknown, rule: unknown) {
  const parsedIp = parseAddress(normalizeIp(ip));
  const parsedRule = parseCidr(rule);
  if (!parsedIp || !parsedRule) return false;
  if (parsedIp.version !== parsedRule.version) {
    // `::ffff:0:0/96` and longer are the IPv6 spelling of an IPv4 network.
    if (parsedRule.version === 6 && parsedRule.prefix >= 96 && parsedIp.version === 4) {
      const embedded = parsedRule.number & 0xffffffffn;
      const embeddedPrefix = parsedRule.prefix - 96;
      const hostBits = BigInt(32 - embeddedPrefix);
      const mask = hostBits === 32n ? 0n : ((1n << 32n) - 1n) ^ ((1n << hostBits) - 1n);
      return (parsedIp.number & mask) === (embedded & mask);
    }
    return false;
  }
  const width = parsedIp.version === 4 ? 32 : 128;
  const hostBits = BigInt(width - parsedRule.prefix);
  if (hostBits === BigInt(width)) return true;
  const mask = ((1n << BigInt(width)) - 1n) ^ ((1n << hostBits) - 1n);
  return (parsedIp.number & mask) === parsedRule.number;
}

export function ipMatchesAllowlist(ip: unknown, allowedIps: unknown = []) {
  const normalized = normalizeIp(ip);
  if (!normalized) return false;
  return (Array.isArray(allowedIps) ? allowedIps : []).some((rule) => ipInCidr(normalized, rule));
}

export function resolveClientIp(headers: Record<string, unknown> = {}, remoteAddress = "", { trustProxy = false }: { trustProxy?: boolean } = {}) {
  if (trustProxy) {
    const forwarded = String(headers["x-forwarded-for"] ?? "").split(",")[0]!.trim();
    const normalized = normalizeIp(forwarded);
    if (normalized) return normalized;
  }
  return normalizeIp(remoteAddress) || "unknown";
}

export interface ClientIpLog {
  client_ip?: unknown; created_at?: string; blocked?: unknown; block_reason?: unknown; ip_allowlist_would_block?: unknown;
}
interface ClientIpSummary { ip: string; last_seen_at: string | undefined; request_count: number; blocked_count: number; would_block_count: number; in_allowlist: boolean }
export function summarizeClientIpLogs(rows: ClientIpLog[] | unknown, { days = 30, allowedIps = [], now = Date.now() }: { days?: number; allowedIps?: unknown; now?: number } = {}) {
  const cutoff = Number(now) - Math.max(1, Math.min(90, Number(days) || 30)) * 86400000;
  const aggregates = new Map<string, ClientIpSummary>();
  for (const row of (Array.isArray(rows) ? rows : []) as ClientIpLog[]) {
    const ip = normalizeIp(row?.client_ip);
    const timestamp = Date.parse(row?.created_at || "");
    if (!ip || !Number.isFinite(timestamp) || timestamp < cutoff) continue;
    const current = aggregates.get(ip) || {
      ip,
      last_seen_at: row.created_at,
      request_count: 0,
      blocked_count: 0,
      would_block_count: 0,
      in_allowlist: false,
    };
    current.request_count += 1;
    if (row.blocked || row.block_reason === "ip_not_allowed") current.blocked_count += 1;
    if (row.ip_allowlist_would_block) current.would_block_count += 1;
    if (String(row.created_at) > String(current.last_seen_at)) current.last_seen_at = row.created_at;
    aggregates.set(ip, current);
  }
  const items = [...aggregates.values()]
    .map((row) => ({ ...row, in_allowlist: ipMatchesAllowlist(row.ip, allowedIps) }))
    .sort((left, right) => String(right.last_seen_at).localeCompare(String(left.last_seen_at)) || left.ip.localeCompare(right.ip));
  return items;
}
