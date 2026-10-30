/** Headers that may survive an internal account-runtime hop. Never forward
 * control-plane authentication, transport metadata, cookies or hop framing. */
export function accountUpstreamHeaders(input: Headers | Record<string, unknown> = {}): Record<string, string> {
  const entries = input instanceof Headers ? [...input.entries()] : Object.entries(input);
  const connection = entries.find(([name]) => name.toLowerCase() === "connection")?.[1];
  const excluded = new Set(["host", "content-length", "connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade", "cookie", "set-cookie", "x-api-key", ...String(connection || "").toLowerCase().split(",").map(v => v.trim())]);
  const result: Record<string, string> = {};
  for (const [rawName, rawValue] of entries) {
    const name = rawName.toLowerCase();
    if (excluded.has(name) || name.startsWith("x-account-runtime-") || name.startsWith("x-runtime-") || name === "x-anthropic-endpoint") continue;
    if (!/^[a-z0-9!#$%&'*+.^_`|~-]+$/.test(name) || rawValue == null) continue;
    const value = Array.isArray(rawValue) ? rawValue.join(", ") : String(rawValue);
    if (/[\r\n\0]/.test(value)) throw new Error("upstream_header_invalid");
    result[name] = value;
  }
  return result;
}
