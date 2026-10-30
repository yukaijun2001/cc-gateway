export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw Object.assign(new Error("Request body must be a JSON object"), { status: 400 });
  }
  return value as Record<string, unknown>;
}
