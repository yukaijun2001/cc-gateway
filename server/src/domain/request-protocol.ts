/** Normalize protocol envelopes only; tool inputs, schemas and signed thinking
 * are opaque caller data. Never fabricate a missing execution result/image. */
type RecordValue = Record<string, unknown>;
const object = (value: unknown): value is RecordValue => !!value && typeof value === 'object' && !Array.isArray(value);
export interface RequestProtocolIssue { code: string; message: string; path: string }

function imageMime(bytes: Buffer): string | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'))) return 'image/gif';
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}
function imageData(source: RecordValue): { data: string; mime: string | null } | null {
  if (typeof source.data !== 'string') return null;
  const data = source.data.replace(/^data:image\/[A-Za-z0-9.+-]+;base64,/i, '').replace(/[\t\n\r ]/g, '');
  if (!data || data.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data) || data.includes('=') && data.length % 4 !== 0) return null;
  const bytes = Buffer.from(data, 'base64');
  if (bytes.toString('base64').replace(/=+$/, '') !== data.replace(/=+$/, '')) return null;
  return { data: bytes.toString('base64'), mime: imageMime(bytes) };
}
function visitContent(content: unknown, path: string, fn: (block: RecordValue, path: string) => void) {
  if (!Array.isArray(content)) return;
  content.forEach((block, index) => {
    if (!object(block)) return;
    const location = `${path}.${index}`; fn(block, location);
    if (['tool_result', 'mcp_tool_result'].includes(String(block.type))) visitContent(block.content, `${location}.content`, fn);
  });
}

// A mid-conversation system message must contain at least one block. An
// empty one carries no instruction, so it is dropped rather than rejected.
// An empty system message with output_config is a per-message effort change
// and is kept.
function emptySystemMessage(message: unknown) {
  return object(message) && message.role === 'system' && !Object.hasOwn(message, 'output_config')
    && (message.content === '' || Array.isArray(message.content) && message.content.length === 0);
}

export function normalizeRequestProtocol(payload: RecordValue, { keepEmptySystem = false } = {}) {
  if (!object(payload) || !Array.isArray(payload.messages)) return;
  const messages = payload.messages = keepEmptySystem ? payload.messages : payload.messages.filter(message => !emptySystemMessage(message));
  for (const [index, message] of messages.entries()) {
    if (!object(message)) continue;
    visitContent(message.content, `messages.${index}.content`, block => {
      if (block.type !== 'image' || !object(block.source) || block.source.type !== 'base64') return;
      const decoded = imageData(block.source);
      if (decoded?.mime) block.source = { ...block.source, data: decoded.data, media_type: decoded.mime };
    });
    // Results must precede ordinary content, including text produced when an
    // unavailable historical local tool was detached by the template policy.
    if (message.role === 'user' && Array.isArray(message.content) && message.content.some(block => object(block) && block.type === 'tool_result')) {
      message.content = [...message.content.filter(block => object(block) && block.type === 'tool_result'), ...message.content.filter(block => !object(block) || block.type !== 'tool_result')];
    }
  }
}

export function requestProtocolIssue(payload: RecordValue): RequestProtocolIssue | null {
  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  let issue: RequestProtocolIssue | null = null;
  for (const [index, message] of messages.entries()) {
    if (!object(message)) continue;
    visitContent(message.content, `messages.${index}.content`, (block, path) => {
      if (issue || block.type !== 'image' || !object(block.source) || block.source.type !== 'base64') return;
      const decoded = imageData(block.source);
      if (!decoded?.mime) issue = { code: 'invalid_image_data', path: `${path}.source.data`, message: `${path}.source.data: expected base64 data for a JPEG, PNG, GIF or WebP image; resend the original image. The gateway cannot reconstruct missing or corrupt bytes.` };
    });
    if (issue) return issue;
  }
  // Treat consecutive same-role messages as the API's logical turn, without
  // modifying message metadata or moving results across assistant turns.
  const turns: Array<{ role: unknown; index: number; blocks: RecordValue[] }> = [];
  for (const [index, message] of messages.entries()) {
    if (!object(message) || emptySystemMessage(message)) continue;
    const blocks = Array.isArray(message.content) ? message.content.filter(object) : [];
    const previous = turns.at(-1);
    if (previous && previous.role === message.role) previous.blocks.push(...blocks);
    else turns.push({ role: message.role, index, blocks: [...blocks] });
  }
  for (const [index, turn] of turns.entries()) {
    const calls = turn.role === 'assistant' ? turn.blocks.filter(block => block.type === 'tool_use') : [];
    if (calls.length) {
      const next = turns[index + 1];
      const results = next?.role === 'user' ? next.blocks.filter(block => block.type === 'tool_result') : [];
      const missing = calls.filter(call => !results.some(result => result.tool_use_id === call.id));
      if (missing.length) return { code: 'tool_result_missing', path: `messages.${turn.index}`, message: `messages.${turn.index}: ${missing.length} tool_use block(s) lack a matching tool_result in the immediately following user turn. Complete the tool execution or resend complete conversation history; no tool results were fabricated.` };
    }
    if (turn.role === 'user') {
      const previous = turns[index - 1];
      const calls = previous?.role === 'assistant' ? previous.blocks.filter(block => block.type === 'tool_use') : [];
      const seen = new Set<unknown>();
      for (const result of turn.blocks.filter(block => block.type === 'tool_result')) {
        if (seen.has(result.tool_use_id) || !calls.some(call => call.id === result.tool_use_id)) return { code: 'tool_result_unmatched', path: `messages.${turn.index}`, message: `messages.${turn.index}: tool_result must match exactly one tool_use in the preceding assistant turn. Resend complete conversation history.` };
        seen.add(result.tool_use_id);
      }
    }
  }
  return null;
}
