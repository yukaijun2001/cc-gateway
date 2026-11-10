import type { IncomingMessage } from "node:http";
export class RequestInputError extends Error {
  readonly expose = true;
  constructor(message: string, readonly statusCode = 400) { super(message); }
}
export async function readBody(request: IncomingMessage, maximumBytes = 1024 * 1024): Promise<Buffer> {
  const declared = Number(request.headers["content-length"]);
  if (Number.isFinite(declared) && declared > maximumBytes) throw new RequestInputError("request body too large", 413);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    size += part.length;
    if (size > maximumBytes) throw new RequestInputError("request body too large", 413);
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}
export async function readJsonObject(request: IncomingMessage, maximumBytes: number): Promise<unknown> {
  const type = String(request.headers['content-type'] ?? '').split(';')[0]!.trim().toLowerCase();
  if (type && type !== 'application/json' && !/^application\/[a-z0-9.+-]+\+json$/.test(type)) throw new RequestInputError('Content-Type must be application/json', 415);
  const bytes = await readBody(request, maximumBytes);
  if (!bytes.length) return {};
  if (!type) throw new RequestInputError('Content-Type must be application/json', 415);
  const text = bytes.toString("utf8");
  const first = text.trimStart()[0];
  if (first !== "{" && first !== "[") throw new RequestInputError('Request body must be a JSON object');
  let parsed: unknown;
  try { parsed = JSON.parse(text) as unknown; }
  catch { throw new RequestInputError("Invalid JSON"); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new RequestInputError('Request body must be a JSON object');
  // Do not reject nested JSON Schema property names: user tool definitions may
  // legitimately describe fields such as "constructor". Identity writes use
  // their own strict field allowlist rather than a global payload rewrite.
  if (Object.keys(parsed).some(key => ['__proto__', 'constructor', 'prototype'].includes(key))) throw new RequestInputError('Reserved JSON property');
  return parsed;
}

export function parseCookies(raw = ""): Record<string, string> {
  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of raw.split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    try { result[part.slice(0, at).trim()] = decodeURIComponent(part.slice(at + 1).trim()); }
    catch { /* Ignore malformed cookies without turning an anonymous request into a 500. */ }
  }
  return result;
}
export function consoleBearer(request: IncomingMessage): string | null {
  const authorization = request.headers.authorization ?? "";
  return /^Bearer\s+/i.test(authorization)
    ? authorization.replace(/^Bearer\s+/i, "").trim()
    : parseCookies(request.headers.cookie).offline_session || null;
}
