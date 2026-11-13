type SystemPayload = Record<string, unknown>;
const object = (value: unknown): value is SystemPayload => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Caller system is opaque content: validate its envelope but never rewrite
 * its text, block metadata or cache breakpoints. Only empty content falls back. */
export function callerSystemIssue(payload: SystemPayload): string | null {
  if (!Object.hasOwn(payload, 'system')) return null;
  const value = payload.system;
  if (typeof value === 'string') return null;
  if (!Array.isArray(value) || value.some(block => !object(block) || block.type !== 'text' || typeof block.text !== 'string')) {
    return 'system must be a string or an array of text blocks with string text; invalid system content was not replaced by a gateway template.';
  }
  return null;
}

export function hasCallerSystem(payload: SystemPayload): boolean {
  const value = payload.system;
  return typeof value === 'string' ? value.trim().length > 0
    : Array.isArray(value) && value.some(block => object(block) && typeof block.text === 'string' && block.text.trim().length > 0);
}

export function assertCallerSystem(payload: SystemPayload): void {
  const message = callerSystemIssue(payload);
  if (message) throw Object.assign(new Error(message), { status: 400, code: 'invalid_system', param: 'system' });
}
