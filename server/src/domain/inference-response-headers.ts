/** Forward real provider observability without forwarding cookies, credentials,
 * transport framing or content encodings (JSON/SSE may be decoded/rewritten). */
export function inferenceResponseHeaders(input: Headers | Record<string, unknown>): Record<string, string> {
  const entries = input instanceof Headers ? [...input.entries()] : Object.entries(input);
  const connection = entries.find(([name]) => name.toLowerCase() === 'connection')?.[1];
  const excluded = new Set(String(connection ?? '').toLowerCase().split(',').map(name => name.trim()));
  const result: Record<string, string> = {};
  for (const [key, raw] of entries) {
    const name = key.toLowerCase();
    if (excluded.has(name) || !/^[a-z0-9!#$%&'*+.^_`|~-]+$/.test(name) || raw == null) continue;
    if (!['request-id', 'retry-after', 'content-type', 'cache-control'].includes(name) && !name.startsWith('anthropic-')) continue;
    const value = Array.isArray(raw) ? raw.join(', ') : String(raw);
    if (!/[\r\n\0]/.test(value)) result[name] = value;
  }
  return result;
}

export function clientInferenceResponseHeaders(input: Headers, traceId: string): Record<string, string> {
  const headers = inferenceResponseHeaders(input);
  delete headers['content-type'];
  delete headers['cache-control'];
  return { ...headers, 'x-request-id': traceId, 'access-control-expose-headers': [...Object.keys(headers), 'x-request-id'].join(', ') };
}
