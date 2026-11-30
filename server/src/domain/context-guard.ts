/** Long-context guard for Claude 4.x models on subscription accounts.
 *
 * Inputs above 200k tokens are billed as long context and a subscription
 * account without Usage credits rejects them with a 429. Before the request
 * reaches upstream, the gateway measures the final outbound body via upstream
 * count_tokens and runs the built-in automatic downgrade flow ('auto'):
 *   - Reject the first AUTO_REJECT_BEFORE_TRUNCATE (2) consecutive oversized
 *     requests in a conversation with Anthropic's exact
 *     "prompt is too long: N tokens > M maximum" 400 so clients like Claude
 *     Code trigger reactive compaction.
 *   - If the same conversation still sends an oversized request on the 3rd+
 *     attempt (client cannot compact or compaction failed), automatically fall
 *     back to deterministic truncation to targetTokens without summarisation:
 *     1. Messages outside the recent window, oldest first: shorten long
 *        tool_result text (head and tail kept) and replace images/documents
 *        with a one-line placeholder.
 *     2. Drop the oldest turns. The first user message and the recent turns
 *        are kept. A tool_use and its tool_result stay together, and
 *        user/assistant still alternate.
 *     3. If one message is still too large, cut out the middle of the largest
 *        text blocks.
 * Cut points are chosen from fixed buckets of the amount to remove (every
 * 50k tokens), so the same conversation keeps the same kept prefix across
 * turns and the prompt cache stays valid until the next bucket is crossed.
 * Pure functions and an in-memory short-TTL tracker; counting via upstream
 * count_tokens lives in the gateway. */
import { createHash } from 'node:crypto';

type Row = Record<string, unknown>;
const isObject = (value: unknown): value is Row => value !== null && typeof value === 'object' && !Array.isArray(value);

export type ContextGuardMode = 'auto';
export interface ContextGuardOptions { enabled: boolean; mode: ContextGuardMode; limitTokens: number; targetTokens: number }
export const DEFAULT_CONTEXT_GUARD: Readonly<ContextGuardOptions> = Object.freeze({ enabled: true, mode: 'auto', limitTokens: 200_000, targetTokens: 160_000 });
export const AUTO_REJECT_BEFORE_TRUNCATE = 2;
export const CONTEXT_REJECT_TTL_MS = 10 * 60_000;
export const CONTEXT_BUCKET_TOKENS = 50_000;
/** Messages at the end that steps 1 and 2 never touch. */
export const KEEP_RECENT_MESSAGES = 6;
const SHORTEN_MIN_CHARS = 4_000, KEEP_HEAD_CHARS = 1_500, KEEP_TAIL_CHARS = 500, MIN_CUT_CHARS = 2_000;
const CHARS_PER_TOKEN = 3;

export function normalizeContextGuard(value: unknown): ContextGuardOptions {
  const input = isObject(value) ? value : {};
  const int = (raw: unknown, fallback: number) => {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.round(Math.min(1_000_000, Math.max(10_000, n))) : fallback;
  };
  const limitTokens = int(input.limitTokens, DEFAULT_CONTEXT_GUARD.limitTokens);
  let targetTokens = int(input.targetTokens, DEFAULT_CONTEXT_GUARD.targetTokens);
  if (targetTokens >= limitTokens) targetTokens = Math.max(10_000, Math.floor(limitTokens * 0.8));
  return { enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_CONTEXT_GUARD.enabled, mode: 'auto', limitTokens, targetTokens };
}

/** Exact Anthropic invalid_request_error message format recognized by Claude
 * Code's reactive compaction (matches /prompt is too long[^0-9]*(\d+)\s*tokens?\s*>\s*(\d+)/i). */
export function promptTooLongMessage(tokens: number, limit: number): string {
  const max = Math.max(1, Math.round(limit));
  const actual = Math.max(max + 1, Math.ceil(tokens));
  return `prompt is too long: ${actual} tokens > ${max} maximum`;
}

function explicitSessionId(payload: Row, headers: Record<string, unknown> = {}): string {
  for (const [key, raw] of Object.entries(headers)) {
    if (key.toLowerCase() !== 'x-claude-code-session-id') continue;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  const metadata = isObject(payload.metadata) ? payload.metadata : null;
  if (!metadata) return '';
  for (const key of ['session_id', 'sessionId']) {
    if (typeof metadata[key] === 'string' && (metadata[key] as string).trim()) return (metadata[key] as string).trim();
  }
  const user = metadata.user_id;
  if (typeof user === 'string' && user.trim()) {
    try {
      const parsed = JSON.parse(user);
      if (isObject(parsed)) {
        for (const key of ['session_id', 'sessionId']) {
          if (typeof parsed[key] === 'string' && (parsed[key] as string).trim()) return (parsed[key] as string).trim();
        }
      }
    } catch {
      const match = /_session_([^\s]+)/.exec(user);
      if (match?.[1]) return match[1].trim();
    }
  }
  return '';
}

/** Stable conversation key for auto mode's consecutive-rejection counter.
 * Scoped by client + model so Haiku side-queries on the same CC session do not
 * clear the main Opus/Sonnet conversation's rejection count. Clients without a
 * session header/metadata fall back to hashing the first message. */
export function conversationGuardKey(clientId: string, payload: Row, headers: Record<string, unknown> = {}): string {
  const client = String(clientId || '').trim() || 'anon';
  const model = String(payload.model ?? '').trim().toLowerCase() || 'unknown';
  const session = explicitSessionId(payload, headers);
  if (session) return `${client}|${model}|s:${session}`;
  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  const seed = messages.length ? JSON.stringify(messages[0]).slice(0, 4_096) : JSON.stringify(payload.system ?? null).slice(0, 4_096);
  const hash = createHash('sha256').update(seed).digest('hex').slice(0, 16);
  return `${client}|${model}|m:${hash}`;
}

/** Bounded in-memory tracker for consecutive long-context rejections per
 * conversation in auto mode. */
export class ContextRejectTracker {
  private readonly entries = new Map<string, { count: number; updatedAt: number }>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  constructor({ ttlMs = CONTEXT_REJECT_TTL_MS, maxEntries = 5_000 } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }
  count(key: string, now = Date.now()): number {
    if (!key) return 0;
    const entry = this.entries.get(key);
    if (!entry) return 0;
    if (now - entry.updatedAt > this.ttlMs) {
      this.entries.delete(key);
      return 0;
    }
    return entry.count;
  }
  record(key: string, now = Date.now()): number {
    if (!key) return 0;
    const next = this.count(key, now) + 1;
    this.entries.delete(key);
    this.entries.set(key, { count: next, updatedAt: now });
    this.prune(now);
    return next;
  }
  touch(key: string, now = Date.now()): void {
    if (!key) return;
    const current = this.count(key, now);
    if (!current) return;
    this.entries.delete(key);
    this.entries.set(key, { count: current, updatedAt: now });
  }
  clear(key: string): void {
    if (key) this.entries.delete(key);
  }
  private prune(now: number): void {
    if (this.entries.size <= this.maxEntries) return;
    for (const [k, v] of this.entries) {
      if (now - v.updatedAt > this.ttlMs || this.entries.size > this.maxEntries) this.entries.delete(k);
      else break;
    }
  }
}

/** claude-<family>-4… (claude-opus-4-6, claude-sonnet-4-5-20250929). 5.x,
 * the old claude-3-5-sonnet form and unparseable names are not guarded. */
export function contextGuardApplies(model: unknown): boolean {
  const major = /^claude-[a-z]+-(\d+)(?:[-.@\[]|$)/i.exec(String(model ?? '').trim())?.[1];
  return major === '4';
}

/** The message that marks a long-context request on an account without
 * Usage credits. Other "Usage credits" 429s are account-level and keep the
 * normal cooldown/failover handling. */
export const LONG_CONTEXT_CREDITS_MESSAGE = /usage credits are required for long context requests/i;
export function isLongContextCreditsError(status: number, message: unknown): boolean {
  return status === 429 && LONG_CONTEXT_CREDITS_MESSAGE.test(String(message ?? ''));
}

/** Cheap pre-check: body bytes / 3. */
export function quickEstimateTokens(payload: unknown): number {
  return Math.ceil(Buffer.byteLength(JSON.stringify(payload ?? null)) / CHARS_PER_TOKEN);
}

const textTokens = (text: unknown) => String(text ?? '').length / CHARS_PER_TOKEN;
function blockTokens(block: unknown): number {
  if (typeof block === 'string') return textTokens(block);
  if (!isObject(block)) return 0;
  switch (block.type) {
    case 'text': return textTokens(block.text);
    case 'thinking': return textTokens(block.thinking);
    case 'redacted_thinking': return String(block.data ?? '').length / 4;
    case 'image': return 1_600;
    case 'document': {
      const source = isObject(block.source) ? block.source : {};
      if (source.type === 'base64') return String(source.data ?? '').length * 0.75 / 1024 * 60;
      if (source.type === 'text') return textTokens(source.data);
      return textTokens(JSON.stringify(source));
    }
    case 'tool_result': return contentTokens(block.content) + 10;
    default: return textTokens(JSON.stringify(block));
  }
}
function contentTokens(content: unknown): number {
  if (typeof content === 'string') return textTokens(content);
  return Array.isArray(content) ? content.reduce((sum: number, block) => sum + blockTokens(block), 0) : 0;
}
export function messageTokens(message: unknown): number {
  return isObject(message) ? contentTokens(message.content) + 4 : 0;
}
/** Structured estimate of the fixed part: system + tools. */
export function fixedTokens(payload: Row): number {
  const system = typeof payload.system === 'string' ? textTokens(payload.system) : contentTokens(payload.system);
  return system + (Array.isArray(payload.tools) ? textTokens(JSON.stringify(payload.tools)) : 0);
}
/** Structured estimate in "estimate units". Calibrate against count_tokens. */
export function estimateTokens(payload: Row): number {
  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  return fixedTokens(payload) + messages.reduce((sum: number, message) => sum + messageTokens(message), 0);
}

/** Body accepted by /v1/messages/count_tokens. */
export function countTokensBody(payload: Row): Row {
  const body: Row = {};
  for (const key of ['model', 'messages', 'system', 'tools', 'tool_choice', 'thinking', 'mcp_servers', 'context_management', 'output_config']) {
    if (payload[key] !== undefined) body[key] = payload[key];
  }
  return body;
}

function cutMiddle(text: string, keep: number): string {
  if (text.length <= keep) return text;
  const head = Math.ceil(keep * 0.75), tail = keep - head;
  const removed = text.length - head - tail;
  return `${text.slice(0, head)}\n…[网关已截断 ${removed} 字符]…\n${text.slice(text.length - tail)}`;
}
const MEDIA_PLACEHOLDER: Record<string, string> = { image: '[网关已移除较早的图片以控制上下文长度]', document: '[网关已移除较早的文档以控制上下文长度]' };
function placeholder(block: Row): Row {
  const out: Row = { type: 'text', text: MEDIA_PLACEHOLDER[String(block.type)] || '[网关已移除较早的内容]' };
  if (block.cache_control !== undefined) out.cache_control = block.cache_control;
  return out;
}
/** Shortens long tool_result text and replaces media in one old message.
 * Deterministic per message, so the same input always gives the same output. */
function compactOldMessage(message: Row, counts: TruncationSteps): Row {
  if (!Array.isArray(message.content)) return message;
  const content = message.content.map((block: unknown) => {
    if (!isObject(block)) return block;
    if (block.type === 'image' || block.type === 'document') { counts.media += 1; return placeholder(block); }
    if (block.type !== 'tool_result') return block;
    if (typeof block.content === 'string') {
      if (block.content.length <= SHORTEN_MIN_CHARS) return block;
      counts.shortened += 1;
      return { ...block, content: cutMiddle(block.content, KEEP_HEAD_CHARS + KEEP_TAIL_CHARS) };
    }
    if (!Array.isArray(block.content)) return block;
    let changed = false;
    const inner = block.content.map((item: unknown) => {
      if (!isObject(item)) return item;
      if (item.type === 'image' || item.type === 'document') { counts.media += 1; changed = true; return placeholder(item); }
      if (item.type === 'text' && typeof item.text === 'string' && item.text.length > SHORTEN_MIN_CHARS) {
        counts.shortened += 1; changed = true;
        return { ...item, text: cutMiddle(item.text, KEEP_HEAD_CHARS + KEEP_TAIL_CHARS) };
      }
      return item;
    });
    return changed ? { ...block, content: inner } : block;
  });
  return { ...message, content };
}

export interface TruncationSteps { shortened: number; media: number; dropped: number; cutMiddle: number }
export interface TruncationResult { payload: Row; changed: boolean; steps: TruncationSteps; estimatedTokens: number }
export interface TruncationOptions {
  /** Target in real tokens. */
  targetTokens: number;
  /** Real tokens per estimate unit (count_tokens / estimateTokens). */
  ratio?: number;
  bucketTokens?: number;
  keepRecent?: number;
}

const bucketed = (need: number, bucket: number) => Math.ceil(need / bucket) * bucket;

export function truncateContext(input: Row, { targetTokens, ratio = 1, bucketTokens = CONTEXT_BUCKET_TOKENS, keepRecent = KEEP_RECENT_MESSAGES }: TruncationOptions): TruncationResult {
  const scale = Number.isFinite(ratio) && ratio > 0 ? Math.min(3, Math.max(0.3, ratio)) : 1;
  const target = targetTokens / scale, bucket = bucketTokens / scale;
  const steps: TruncationSteps = { shortened: 0, media: 0, dropped: 0, cutMiddle: 0 };
  const original: unknown[] = Array.isArray(input.messages) ? input.messages : [];
  const fixed = fixedTokens(input);
  let messages: Row[] = original.map(message => (isObject(message) ? message : {}) as Row);
  const total = () => fixed + messages.reduce((sum, message) => sum + messageTokens(message), 0);
  const result = (): TruncationResult => {
    const changed = steps.shortened + steps.media + steps.dropped + steps.cutMiddle > 0;
    return { payload: changed ? { ...input, messages } : input, changed, steps, estimatedTokens: Math.ceil(total() * scale) };
  };
  const before = total();
  if (before <= target) return result();

  // Step 1: compact old messages oldest-first until the bucketed amount is saved.
  const eligible = Math.max(0, messages.length - keepRecent);
  const goal = bucketed(before - target, bucket);
  let saved = 0;
  for (let i = 0; i < eligible && saved < goal; i += 1) {
    const next = compactOldMessage(messages[i]!, steps);
    saved += messageTokens(messages[i]) - messageTokens(next);
    messages[i] = next;
  }
  if (total() <= target) return result();

  // Step 2: drop the oldest turns. The first message stays; the kept tail
  // must start with an assistant message so roles still alternate, and since
  // that assistant's tool_results follow it, tool_use/tool_result pairs stay
  // together. Everything dropped is a contiguous prefix after message 0.
  const sizes = messages.map(messageTokens);
  const current = total();
  const need = current - target, dropGoal = bucketed(need, bucket);
  let dropped = 0, cut = -1, fallbackCut = -1, lastCut = -1;
  for (let i = 1; i < messages.length - 1; i += 1) {
    dropped += sizes[i]!;
    const at = i + 1;
    if (at > messages.length - 2 || messages[at]!.role !== 'assistant' || messages[i]!.role !== 'user') continue;
    lastCut = at;
    if (fallbackCut < 0 && dropped >= need) fallbackCut = at;
    if (dropped >= dropGoal) { cut = at; break; }
  }
  const chosen = cut > 0 ? cut : fallbackCut > 0 ? fallbackCut : lastCut;
  if (chosen > 1 && messages[0]!.role === 'user') {
    const removed = chosen - 1;
    steps.dropped = removed;
    const first = messages[0]!;
    const note = { type: 'text', text: `[网关提示：对话超出上下文上限，已省略较早的 ${removed} 条消息]` };
    const content = typeof first.content === 'string' ? [{ type: 'text', text: first.content }, note] : Array.isArray(first.content) ? [...first.content, note] : [note];
    messages = [{ ...first, content }, ...messages.slice(chosen)];
  }
  if (total() <= target) return result();

  // Step 3: cut the middle of the largest text blocks (any message, the last
  // one included). Thinking blocks and signatures are never modified.
  for (let round = 0; round < 32 && total() > target; round += 1) {
    let best: { m: number; b: number; inner: number; length: number } | null = null;
    messages.forEach((message, m) => {
      if (typeof message.content === 'string') {
        if (!best || message.content.length > best.length) best = { m, b: -1, inner: -1, length: message.content.length };
        return;
      }
      if (!Array.isArray(message.content)) return;
      message.content.forEach((block: unknown, b: number) => {
        if (!isObject(block)) return;
        if (block.type === 'text' && typeof block.text === 'string' && (!best || block.text.length > best.length)) best = { m, b, inner: -1, length: block.text.length };
        if (block.type === 'tool_result') {
          if (typeof block.content === 'string' && (!best || block.content.length > best.length)) best = { m, b, inner: -2, length: block.content.length };
          if (Array.isArray(block.content)) block.content.forEach((item: unknown, inner: number) => {
            if (isObject(item) && item.type === 'text' && typeof item.text === 'string' && (!best || item.text.length > best.length)) best = { m, b, inner, length: item.text.length };
          });
        }
      });
    });
    const pick = best as { m: number; b: number; inner: number; length: number } | null;
    if (!pick || pick.length <= MIN_CUT_CHARS) break;
    const keep = Math.max(MIN_CUT_CHARS, Math.floor(pick.length - (total() - target) * CHARS_PER_TOKEN) - 100);
    const message = messages[pick.m]!;
    steps.cutMiddle += 1;
    if (pick.b === -1) { messages[pick.m] = { ...message, content: cutMiddle(String(message.content), keep) }; continue; }
    const content = [...(message.content as unknown[])];
    const block = content[pick.b] as Row;
    if (pick.inner === -1) content[pick.b] = { ...block, text: cutMiddle(String(block.text), keep) };
    else if (pick.inner === -2) content[pick.b] = { ...block, content: cutMiddle(String(block.content), keep) };
    else {
      const inner = [...(block.content as unknown[])];
      const item = inner[pick.inner] as Row;
      inner[pick.inner] = { ...item, text: cutMiddle(String(item.text), keep) };
      content[pick.b] = { ...block, content: inner };
    }
    messages[pick.m] = { ...message, content };
  }
  return result();
}
