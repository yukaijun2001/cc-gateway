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
  const bytes = await readBody(request, maximumBytes);
  if (!bytes.length) return {};
  const text = bytes.toString("utf8");
  const first = text.trimStart()[0];
  if (first !== "{" && first !== "[") throw new RequestInputError(`Unexpected token '${first}', "${text}" is not valid JSON`);
  try { return JSON.parse(text) as unknown; }
  catch (cause) { throw new RequestInputError(cause instanceof Error ? cause.message : "Invalid JSON"); }
}

export function parseCookies(raw = ""): Record<string, string> {
  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of raw.split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    result[part.slice(0, at).trim()] = decodeURIComponent(part.slice(at + 1).trim());
  }
  return result;
}
export function consoleBearer(request: IncomingMessage): string | null {
  const authorization = request.headers.authorization ?? "";
  return /^Bearer\s+/i.test(authorization)
    ? authorization.replace(/^Bearer\s+/i, "").trim()
    : parseCookies(request.headers.cookie).offline_session || null;
}
