/**
 * Compatibility candidates for model probes and discovery-disabled deployments.
 *
 * Live discovery and Key-scoped verification are implemented in model-discovery.
 * This list supplies fallback candidates when an account cannot read the
 * official catalogue; it is never proof that a particular account has access.
 * Operators can append probe candidates with PUBLIC_MODELS.
 */
export interface PublicClaudeModel { id: string; display_name: string }

export const PUBLIC_CLAUDE_MODELS = Object.freeze([
  { id: "claude-fable-5-1", display_name: "Claude Fable 5.1" },
  { id: "claude-mythos-5-1", display_name: "Claude Mythos 5.1" },
  { id: "claude-fable-5", display_name: "Claude Fable 5" },
  { id: "claude-mythos-5", display_name: "Claude Mythos 5" },
  { id: "claude-opus-5-6", display_name: "Claude Opus 5.6" },
  { id: "claude-opus-5-5", display_name: "Claude Opus 5.5" },
  { id: "claude-opus-5", display_name: "Claude Opus 5" },
  { id: "claude-opus-4-8", display_name: "Claude Opus 4.8" },
  { id: "claude-opus-4-7", display_name: "Claude Opus 4.7" },
  { id: "claude-opus-4-6", display_name: "Claude Opus 4.6" },
  { id: "claude-opus-4-5", display_name: "Claude Opus 4.5" },
  { id: "claude-opus-4-5-20251101", display_name: "Claude Opus 4.5 (20251101)" },
  { id: "claude-sonnet-5-6", display_name: "Claude Sonnet 5.6" },
  { id: "claude-sonnet-5-5", display_name: "Claude Sonnet 5.5" },
  { id: "claude-sonnet-5", display_name: "Claude Sonnet 5" },
  { id: "claude-sonnet-4-6", display_name: "Claude Sonnet 4.6" },
  // claude-sonnet-4-5 and claude-sonnet-4-5-20250929 are retired upstream; no longer probed.
  { id: "claude-haiku-5-5", display_name: "Claude Haiku 5.5" },
  { id: "claude-haiku-4-5", display_name: "Claude Haiku 4.5" },
  { id: "claude-haiku-4-5-20251001", display_name: "Claude Haiku 4.5 (20251001)" },
]);

const MODEL_ID = /^claude-[A-Za-z0-9._:-]{1,150}$/;

/**
 * Models retired upstream. Old capability records for these ids are hidden from
 * account status, never probed and never listed, unless an operator explicitly
 * re-adds the id through PUBLIC_MODELS.
 */
export const RETIRED_CLAUDE_MODELS: ReadonlySet<string> = new Set([
  "claude-sonnet-4-5",
  "claude-sonnet-4-5-20250929",
]);

export function isRetiredClaudeModel(model: string, env: { PUBLIC_MODELS?: string } = process.env) {
  if (!RETIRED_CLAUDE_MODELS.has(model)) return false;
  return !String(env.PUBLIC_MODELS || "").split(/[,\s]+/).includes(model);
}

export function publicClaudeModels(env: { PUBLIC_MODELS?: string } = process.env): PublicClaudeModel[] {
  const extra = String(env.PUBLIC_MODELS || "")
    .split(/[,\s]+/)
    .map((id) => id.trim())
    .filter((id) => MODEL_ID.test(id));
  const seen = new Set();
  const models: PublicClaudeModel[] = [];
  for (const model of [...PUBLIC_CLAUDE_MODELS, ...extra.map((id) => ({ id, display_name: id }))]) {
    if (seen.has(model.id)) continue;
    seen.add(model.id);
    models.push({ ...model });
  }
  return models;
}

export function isPublicClaudeModel(model: unknown, env: { PUBLIC_MODELS?: string } = process.env) {
  return publicClaudeModels(env).some((item) => item.id === model);
}
