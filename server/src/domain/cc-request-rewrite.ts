import type { NormalizedAccountOptions } from './account-policy-templates.js';
import type { RewriteRecord, RewriteInput, RewriteResult, RewriteRule, RewritePayloadView, RewriteTemplateView, ToolMapping } from './cc-request-contracts.js';
import { createHash, randomUUID } from "node:crypto";
import {
  DEFAULT_ACCOUNT_OPTIONS,
  normalizeAccountOptions,
} from "./account-policy-templates.js";
import { ccTemplateHeaders, suppliedCcTemplatePayload } from "./cc-template-payload.js";
import { normalizeRequestProtocol } from './request-protocol.js';
import { assertCallerSystem, hasCallerSystem } from './caller-system.js';

const isObject = (value: unknown): value is RewriteRecord => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = <T>(value: T): T => structuredClone(value);
const textOf = (block: unknown) => isObject(block) && typeof block.text === "string" ? block.text : null;
const SYSTEM_REWRITE_LIMIT = 32;
const SENSITIVE_HEADERS = new Set([
  "authorization", "proxy-authorization", "cookie", "set-cookie", "host",
  "content-length", "connection", "transfer-encoding", "x-api-key",
]);

function parseRules(text: unknown): RewriteRule[] {
  if (typeof text !== "string" || !text.trim()) return [];
  const rules: RewriteRule[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const rule = JSON.parse(line);
      if (!isObject(rule) || typeof rule.find !== "string" || !rule.find) continue;
      if (rule.enabled === false) continue;
      const flags = typeof rule.flags === "string" && /^[gims]*$/.test(rule.flags) ? rule.flags : "g";
      if (rule.regex === true) new RegExp(rule.find, flags);
      rules.push({ ...rule, flags } as RewriteRule);
      if (rules.length >= SYSTEM_REWRITE_LIMIT) break;
    } catch {
      // The HTTP editor rejects malformed rows. A persisted bad row is skipped
      // instead of making every request fail.
    }
  }
  return rules;
}

function rewriteText(text: unknown, rules: RewriteRule[]) {
  let value = String(text);
  for (const rule of rules) {
    const replacement = String(rule.replace ?? "");
    if (rule.regex === true) {
      try {
        value = value.replace(new RegExp(rule.find, rule.flags), replacement);
      } catch {
        // Invalid persisted expressions do not break the request path.
      }
    } else {
      value = value.split(rule.find).join(replacement);
    }
  }
  return value;
}

function normalizeSystem(payload: RewritePayloadView, options: NormalizedAccountOptions) {
  if (!Object.hasOwn(payload, "system") || payload.system == null) return;
  if (options.clean.normalizeSystemToBlocks) {
    if (typeof payload.system === "string") payload.system = [{ type: "text", text: payload.system }];
    else if (Array.isArray(payload.system)) {
      payload.system = payload.system.map((block) => typeof block === "string" ? { type: "text", text: block } : block);
    }
  }
  if (options.clean.systemText) {
    const rules = options.clean.systemRewriteEnabled ? parseRules(options.clean.systemRewriteRules) : [];
    if (Array.isArray(payload.system)) {
      payload.system = payload.system.map((block) => {
        const text = textOf(block);
        return text == null ? block : { ...(block as RewriteRecord), text: rewriteText(text, rules) };
      });
    } else if (typeof payload.system === "string") {
      payload.system = rewriteText(payload.system, rules);
    }
  }
}

function convertOpenAiTools(tools: unknown, options: NormalizedAccountOptions) {
  if (!Array.isArray(tools) || options.clean.convertOpenAIFunctionTools === false) return tools;
  return tools.map((tool) => {
    if (!isObject(tool) || tool.type !== "function" || !isObject(tool.function)) return tool;
    const fn = tool.function;
    const { type: _type, function: _fn, ...extensions } = tool;
    return {
      ...extensions,
      name: String(fn.name ?? ""),
      ...(typeof fn.description === "string" ? { description: fn.description } : {}),
      input_schema: isObject(fn.parameters) ? fn.parameters : { type: "object", properties: {} },
    };
  });
}

const COMMON_CC_TOOL_NAMES = new Map([
  ["read", "Read"], ["write", "Write"], ["edit", "Edit"], ["bash", "Bash"],
  ["shell", "Bash"], ["exec", "Bash"], ["run", "Bash"], ["skill", "Skill"],
  ["task", "Agent"], ["agent", "Agent"], ["workflow", "Workflow"],
  ["tool_search", "ToolSearch"], ["toolsearch", "ToolSearch"],
  ["ask_user_question", "AskUserQuestion"], ["askuserquestion", "AskUserQuestion"],
  ["schedule_wakeup", "ScheduleWakeup"], ["schedulewakeup", "ScheduleWakeup"],
  ["task_stop", "TaskStop"], ["taskstop", "TaskStop"],
]);

function canonicalToolName(name: unknown, templateNames: string[]): string {
  const raw = String(name ?? "");
  if (!raw) return raw;
  const exact = templateNames.find((candidate) => candidate.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;
  if (COMMON_CC_TOOL_NAMES.has(raw.toLowerCase())) return COMMON_CC_TOOL_NAMES.get(raw.toLowerCase())!;
  if (/^sessions?[_-]/i.test(raw)) {
    return `Sessions${raw.replace(/^sessions?[_-]/i, "").replace(/(^|[_-])(\w)/g, (_, _x, c) => c.toUpperCase())}`;
  }
  return raw;
}

function camelCaseKey(key: string) {
  return String(key).replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}

function canonicalizeTools(tools: unknown, template: RewriteTemplateView | null | undefined) {
  if (!Array.isArray(tools)) return { tools, mapping: new Map<string, string>() };
  const templateNames = (template?.tools ?? []).map((tool) => String(tool?.name ?? "")).filter(Boolean);
  const mapping = new Map<string, string>();
  const names = new Set(tools.flatMap(tool => isObject(tool) && typeof tool.name === 'string' ? [tool.name] : []));
  const used = new Set<string>();
  const next = tools.map((tool) => {
    if (!isObject(tool) || typeof tool.name !== "string") return tool;
    // Native server tools have provider-owned schemas and names, not a local
    // client function to alias (for example tool_search_tool_regex_*).
    if (tool.type != null && tool.type !== 'custom') { used.add(tool.name); return tool; }
    const canonical = canonicalToolName(tool.name, templateNames);
    if (canonical === tool.name || names.has(canonical) || used.has(canonical)) { used.add(tool.name); return tool; }
    used.add(canonical);
    mapping.set(canonical, tool.name);
    return {
      ...tool,
      name: canonical,
    };
  });
  return { tools: next, mapping };
}

function compatToolName(name: unknown, used: Set<string>) {
  const base = `Compat${String(name ?? "").replace(/[^A-Za-z0-9_]/g, "_")}`.slice(0, 60) || "CompatTool";
  let candidate = base;
  let index = 2;
  while (used.has(candidate)) candidate = `${base}${index++}`;
  used.add(candidate);
  return candidate;
}

function rewriteThirdPartyToolNames(tools: unknown) {
  if (!Array.isArray(tools)) return { tools, mapping: new Map<string, string>() };
  const used = new Set<string>(tools.flatMap(tool => isObject(tool) && typeof tool.name === 'string' ? [tool.name] : []));
  const mapping = new Map<string, string>();
  const next = tools.map((tool) => {
    if (!isObject(tool) || typeof tool.name !== "string") return tool;
    if (tool.type != null && tool.type !== 'custom') return tool;
    const name = compatToolName(tool.name, used);
    mapping.set(name, tool.name);
    return { ...tool, name };
  });
  return { tools: next, mapping };
}

function rewriteToolChoice(payload: RewritePayloadView, mapping: ToolMapping) {
  if (!isObject(payload.tool_choice) || payload.tool_choice.type !== 'tool' || typeof payload.tool_choice.name !== 'string') return;
  for (const [outbound, original] of mapping) {
    if (payload.tool_choice.name === original) { payload.tool_choice = { ...payload.tool_choice, name: outbound }; return; }
  }
}

function billingText(account: RewriteRecord | null | undefined, payload: RewritePayloadView) {
  const material = JSON.stringify({
    account: account?.account_uuid ?? account?.id ?? "",
    model: payload?.model ?? "",
    messages: Array.isArray(payload?.messages) ? payload.messages.length : 0,
  });
  const secret = String(process.env.CLAUDE_CC_ATTESTATION_SECRET ?? "local-cc-attestation-secret");
  const digest = createHash("sha256").update(secret).update(material).digest("hex").slice(0, 5);
  return `cch=${digest}`;
}

function templateSystem(template: RewriteTemplateView | null | undefined, account: RewriteRecord | null | undefined, payload: RewritePayloadView, options: NormalizedAccountOptions) {
  const blocks = Array.isArray(template?.system_blocks) ? clone(template.system_blocks) : [];
  const rules = options.clean.systemRewriteEnabled ? parseRules(options.clean.systemRewriteRules) : [];
  const rendered = blocks.map((block) => {
    const text = textOf(block);
    return text == null ? block : { ...(block as RewriteRecord), text: rewriteText(text, rules) };
  });
  const hasBilling = rendered.some((block) => /^\s*(?:x-)?anthropic-billing-header\s*:/i.test(String(block?.text ?? "")));
  if (hasBilling) return rendered;
  // The upstream validates the private attestation digest. A locally computed
  // placeholder never matches and makes every message request fail with 429
  // rate_limit_error, so it is only emitted when an operator explicitly asks
  // for the placeholder shape (CLAUDE_CC_BILLING_MODE=forge).
  const billingMode = String(process.env.CLAUDE_CC_BILLING_MODE ?? "off").trim().toLowerCase();
  if (billingMode === "forge") return [{ type: "text", text: billingText(account, payload) }, ...rendered];
  return rendered;
}

/** Template-bound requests always send this system. Without a bound template
 * it is used only when the caller did not supply content. */
export function gatewayFallbackSystem(template: RewriteTemplateView | null | undefined, account: RewriteRecord | null | undefined, payload: RewritePayloadView, options: NormalizedAccountOptions) {
  const blocks = templateSystem(template ?? suppliedCcTemplatePayload() as RewriteTemplateView, account, payload, options);
  if (options.validate.strictContract !== true) return blocks;
  return blocks.map((block) => {
    if (!isObject(block)) return block;
    const { cache_control: _cache, ...rest } = block;
    return rest;
  });
}

function cleanThinking(payload: RewritePayloadView, policy: unknown) {
  if (!Array.isArray(payload?.messages) || policy === "preserve") return;
  for (const message of payload.messages) {
    if (!Array.isArray(message?.content)) continue;
    if (policy === "legacy_cleanup") {
      message.content = message.content.filter((block) => {
        if (!isObject(block)) return true;
        if (block.type === "thinking") return typeof block.signature === "string" && block.signature.length > 0;
        if (block.type === "redacted_thinking") return typeof block.data === "string" && block.data.length > 0;
        return true;
      });
    }
  }
}

function truncateToolTrailing(payload: RewritePayloadView) {
  if (!Array.isArray(payload?.messages)) return;
  for (const message of payload.messages) {
    if (message?.role !== "assistant" || !Array.isArray(message.content)) continue;
    let lastTool = -1;
    for (let index = 0; index < message.content.length; index += 1) {
      if (message.content[index]?.type === "tool_use") lastTool = index;
    }
    if (lastTool >= 0 && lastTool < message.content.length - 1) {
      message.content = message.content.slice(0, lastTool + 1);
    }
  }
}

// Client toolsets are declared as {"type": "computer_toolset_20260801"}; the
// member calls they produce carry toolset_name "computer".
const TOOLSET_TYPE = /^([a-z][a-z0-9_]*)_toolset_\d{8}$/;
function toolsetName(tool: unknown) {
  return isObject(tool) && typeof tool.type === "string" ? TOOLSET_TYPE.exec(tool.type)?.[1] ?? "" : "";
}

function unavailableToolText(name: string, detail = "") {
  const suffix = detail ? `\n${detail}` : "";
  return `[unavailable local tool: ${name}]${suffix}`;
}

/** Reconcile protocol references after the outbound tools have been selected.
 * Only content-block positions are visited: tool inputs, schemas and text are
 * application data, not protocol references. Mutates the caller-owned clone. */
export function reconcileToolReferences(payload: RewritePayloadView, mapping: ToolMapping = new Map()) {
  if (!Array.isArray(payload?.messages)) return;
  const available = new Set((Array.isArray(payload.tools) ? payload.tools : []).map((tool) => tool?.name).filter((name): name is string => typeof name === "string"));
  const aliases = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const [outbound, original] of mapping) {
    if (!available.has(outbound)) continue;
    if (aliases.has(original) && aliases.get(original) !== outbound) ambiguous.add(original);
    aliases.set(original, outbound);
  }
  const resolve = (name: unknown) => typeof name !== "string" ? null : available.has(name) ? name : ambiguous.has(name) ? null : aliases.get(name) ?? null;
  const visit = (block: RewriteRecord, displaced: RewriteRecord[]): RewriteRecord => {
    if (!isObject(block)) return block;
    if (block.type === "tool_reference" && typeof block.tool_name === "string") {
      const name = resolve(block.tool_name);
      return name ? { ...block, tool_name: name } : { type: "text", text: unavailableToolText(block.tool_name) };
    }
    // Toolset members are named by the provider (toolset_name + member), not
    // by a caller tool entry, so they are never aliased.
    if (block.type === "tool_use" && typeof block.name === "string" && block.toolset_name == null) {
      const name = resolve(block.name);
      return name ? { ...block, name } : block;
    }
    if ((block.type === "tool_result" || block.type === "mcp_tool_result") && Array.isArray(block.content)) {
      const content = block.content.map((item) => visit(item, displaced));
      const references = content.filter((item) => item?.type === "tool_reference");
      const ordinary = content.filter((item) => item?.type !== "tool_reference");
      // Anthropic rejects references mixed with text/images in one tool result.
      // Keep search references in the envelope; preserve all other content as
      // sibling message blocks AFTER all original results, so tool-result-first
      // ordering and call/result pairing remain valid for parallel tools too.
      if (references.length && ordinary.length) {
        displaced.push(...ordinary);
        return { ...block, content: references };
      }
      return { ...block, content };
    }
    if (block.type === "tool_search_tool_result" && isObject(block.content) && block.content.type === "tool_search_tool_search_result" && Array.isArray(block.content.tool_references)) {
      // Server search results require a typed reference array, not text blocks.
      // An empty array is valid; keep the result/call pairing and other fields.
      const references = block.content.tool_references.flatMap((ref) => {
        if (!isObject(ref) || ref.type !== "tool_reference") return [ref];
        const name = resolve(ref.tool_name);
        return name ? [{ ...ref, tool_name: name }] : [];
      });
      return { ...block, content: { ...block.content, tool_references: references } };
    }
    return block;
  };
  for (const message of payload.messages) {
    if (!Array.isArray(message?.content)) continue;
    const displaced: RewriteRecord[] = [];
    message.content = message.content.map((block) => visit(block, displaced));
    message.content.push(...displaced);
  }
}

/** Historical calls to a caller's private local tools are preserved as text.
 * The gateway template stays unchanged and is not expanded with those tools. */
function detachUnavailableToolReferences(payload: RewritePayloadView) {
  if (!Array.isArray(payload?.messages)) return;
  const tools = Array.isArray(payload.tools) ? payload.tools : [];
  const available = new Set(tools.map((tool) => isObject(tool) && typeof tool.name === "string" ? tool.name : "").filter(Boolean));
  const toolsets = new Set(tools.map(toolsetName).filter(Boolean));
  const unavailable = new Map<string, string>();
  for (const message of payload.messages) {
    if (!Array.isArray(message?.content)) continue;
    message.content = message.content.flatMap((block) => {
      if (!isObject(block)) return [block];
      // A declared toolset entry has no name; its member calls carry
      // toolset_name (computer, browser) and remain live protocol blocks.
      const member = typeof block.toolset_name === "string" && toolsets.has(block.toolset_name);
      if (block.type === "tool_use" && typeof block.name === "string" && !member && !available.has(block.name)) {
        if (typeof block.id === "string") unavailable.set(block.id, block.name);
        const input = block.input === undefined ? "" : `\ninput: ${JSON.stringify(block.input)}`;
        return [{ type: "text", text: unavailableToolText(block.name, input.trim()) }];
      }
      if (block.type === "tool_result" && typeof block.tool_use_id === "string" && unavailable.has(block.tool_use_id)) {
        const header = { type: "text", text: unavailableToolText(unavailable.get(block.tool_use_id)!, block.is_error === true ? "Tool returned an error." : "") };
        const content = typeof block.content === "string" ? [{ type: "text", text: block.content }] : Array.isArray(block.content) ? block.content : [];
        // Preserve image/document/text results rather than silently dropping
        // all non-text blocks when their local tool is no longer available.
        return [header, ...content.map((item) => isObject(item) && ["text", "image", "document"].includes(String(item.type)) ? item : { type: "text", text: JSON.stringify(item) })];
      }
      return [block];
    });
  }
}

function eachCacheBlock(payload: RewritePayloadView) {
  const blocks: RewriteRecord[] = [];
  if (Array.isArray(payload?.messages)) {
    for (const message of payload.messages) {
      if (!Array.isArray(message?.content)) continue;
      for (const block of message.content) if (isObject(block) && isObject(block.cache_control)) blocks.push(block);
    }
  }
  if (Array.isArray(payload?.tools)) {
    for (const tool of payload.tools) if (isObject(tool) && isObject(tool.cache_control)) blocks.push(tool);
  }
  if (Array.isArray(payload?.system)) {
    for (const block of payload.system) if (isObject(block) && isObject(block.cache_control)) blocks.push(block);
  }
  return blocks;
}

function capCacheControl(payload: RewritePayloadView, limit = 4) {
  for (const block of eachCacheBlock(payload).slice(limit)) delete block.cache_control;
}

function forceCacheTtl5m(payload: RewritePayloadView) {
  for (const block of eachCacheBlock(payload)) {
    if ((block.cache_control as RewriteRecord | null | undefined)?.ttl === "1h") block.cache_control = { ...(block.cache_control as RewriteRecord), ttl: "5m" };
  }
}

function modelMaxTokens(model: unknown) {
  const value = String(model ?? "").toLowerCase();
  if (/opus-4-5|opus-4\.5|sonnet-4-5|sonnet-4\.5/.test(value)) return 64000;
  if (/haiku/.test(value)) return 32000;
  return 32000;
}

function normalizeMaxTokens(payload: RewritePayloadView, options: NormalizedAccountOptions) {
  if (!isObject(payload)) return;
  const present = Number.isSafeInteger(payload.max_tokens) && payload.max_tokens! > 0;
  if (present && options.clean.passthroughMaxTokens !== false) return;
  const cap = modelMaxTokens(payload.model);
  payload.max_tokens = present ? Math.min(cap, Math.max(1024, payload.max_tokens!)) : cap;
}

const REQUEST_FIELDS_TO_HOIST = ["max_tokens"] as const;
const REQUEST_FIELDS_TO_STRIP = ["safeguards"] as const;

function sanitizeNestedRequestFields(target: RewriteRecord, source: RewriteRecord) {
  for (const field of REQUEST_FIELDS_TO_HOIST) {
    if (!Object.hasOwn(source, field)) continue;
    if (target[field] === undefined) target[field] = source[field];
    delete source[field];
  }
  // The public Messages API rejects safeguards at every JSON location with
  // "Extra inputs are not permitted". Clients sometimes place it beside text
  // content; strip it instead of forwarding a request Anthropic cannot parse.
  for (const field of REQUEST_FIELDS_TO_STRIP) delete source[field];
}

export function relocateMisplacedRequestFields(value: unknown, target: RewriteRecord, seen = new WeakSet<object>()) {
  if (!isObject(value) && !Array.isArray(value)) return;
  if (seen.has(value)) return;
  seen.add(value);
  if (value === target) {
    const hoist = (source: RewriteRecord) => {
      for (const key of ['output_config', 'thinking']) {
        if (!Object.hasOwn(source, key)) continue;
        // Signed thinking strings are content. Only request-shaped objects in
        // actual protocol positions are relocatable, never schema/tool data.
        if (key === 'thinking' && (!isObject(source[key]) || !['adaptive', 'enabled', 'disabled', 'between_tools'].includes(String(source[key].type)))) continue;
        if (target[key] === undefined) target[key] = source[key];
        delete source[key];
      }
    };
    const content = (blocks: unknown) => {
      if (!Array.isArray(blocks)) return;
      for (const block of blocks) {
        if (!isObject(block)) continue;
        hoist(block);
        if (['tool_result', 'mcp_tool_result'].includes(String(block.type))) content(block.content);
      }
    };
    for (const message of Array.isArray(target.messages) ? target.messages : []) if (isObject(message)) {
      // {"role":"system","content":[],"output_config":{...}} is the official
      // per-message effort change (mid-conversation-output-config beta).
      if (message.role !== "system") hoist(message);
      content(message.content);
    }
  }
  if (isObject(value) && value !== target) sanitizeNestedRequestFields(target, value);
  for (const [key, nested] of Object.entries(value)) {
    if (value === target && key === 'system') continue;
    // These are caller-owned contracts/data, not Messages request envelopes.
    // A tool may legitimately accept "max_tokens" or "safeguards" as input.
    if (isObject(value) && (key === 'input_schema' || key === 'parameters' || key === 'output_config'
      || key === 'input' && ['tool_use', 'server_tool_use', 'mcp_tool_use'].includes(String(value.type)))) continue;
    relocateMisplacedRequestFields(nested, target, seen);
  }
}

function thinkingActive(payload: RewritePayloadView) {
  return isObject(payload?.thinking) && ["enabled", "adaptive"].includes(String(payload.thinking.type));
}

// Explicit published capabilities, including pinned date variants. Do not
// assume future/unknown model versions have the same restrictions.
const ADAPTIVE_ONLY = /^claude-(?:opus-(?:4-[78]|5(?:-[56])?)|sonnet-5(?:-[56])?|haiku-5-5|(?:fable|mythos)-5(?:-[12])?)(?:-\d{8})?$/;
const NO_FORCED_TOOLS = /^claude-(?:(?:opus|sonnet)-5-[56]|(?:fable|mythos)-5-[12])(?:-\d{8})?$/;
const adaptiveOnly = (payload: RewritePayloadView) => ADAPTIVE_ONLY.test(String(payload.model || ""));
function forcedToolChoice(payload: RewritePayloadView) {
  return isObject(payload?.tool_choice) && ["any", "tool"].includes(String(payload.tool_choice.type));
}
function autoToolChoice(payload: RewritePayloadView) {
  const { name: _name, ...choice } = payload.tool_choice as RewriteRecord;
  payload.tool_choice = { ...choice, type: "auto" };
}
function removeThinkingEdit(payload: RewritePayloadView) {
  const context = payload.context_management;
  if (!isObject(context) || !Array.isArray(context.edits)) return;
  const edits = context.edits.filter(edit => !isObject(edit) || edit.type !== "clear_thinking_20251015");
  if (edits.length === context.edits.length) return;
  const { edits: _edits, ...rest } = context;
  if (edits.length) payload.context_management = { ...rest, edits };
  else if (Object.keys(rest).length) payload.context_management = rest;
  else delete payload.context_management;
}
function continuingThinkingToolTurn(payload: RewritePayloadView) {
  const messages = Array.isArray(payload.messages) ? payload.messages : [];
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index];
    if (!isObject(message) || message.role !== "assistant") continue;
    const content = Array.isArray(message.content) ? message.content : [];
    return content.some(block => isObject(block) && block.type === "tool_use")
      && content.some(block => isObject(block) && ["thinking", "redacted_thinking"].includes(String(block.type)))
      && messages.slice(index + 1).some(next => isObject(next) && next.role === "user"
        && Array.isArray(next.content) && next.content.some(block => isObject(block) && block.type === "tool_result"));
  }
  return false;
}

/** Apply to the cloned request for every policy and Native/Docker transport.
 * Keep caller-owned tool schemas and signed thinking history untouched. */
export function normalizeThinkingToolChoice(payload: RewritePayloadView) {
  if (!isObject(payload)) return;
  if (isObject(payload.thinking) && ['adaptive', 'enabled'].includes(String(payload.thinking.type))) {
    if (payload.thinking.display != null && !['summarized', 'omitted'].includes(String(payload.thinking.display))) delete payload.thinking.display;
    if (payload.thinking.type === 'adaptive') delete payload.thinking.budget_tokens;
  }
  if (adaptiveOnly(payload) && payload.thinking?.type === "enabled") {
    const { budget_tokens: _budget, ...thinking } = payload.thinking;
    payload.thinking = { ...thinking, type: "adaptive" };
  }
  if (!forcedToolChoice(payload)) return;
  if (NO_FORCED_TOOLS.test(String(payload.model || ""))) {
    autoToolChoice(payload);
    if (payload.thinking?.type === "disabled") payload.thinking = { type: "adaptive" };
    return;
  }
  if (payload.thinking?.type === "enabled") {
    // A tool-result continuation belongs to the same assistant turn. Changing
    // its thinking mode would cause another provider error, so retain it.
    if (continuingThinkingToolTurn(payload)) autoToolChoice(payload);
    else { payload.thinking = { type: "disabled" }; removeThinkingEdit(payload); }
  }
  if (forcedToolChoice(payload) && !thinkingActive(payload)) removeThinkingEdit(payload);
}

// Published synchronous Messages output limits (models overview, checked
// 2026-12-22). Unknown or future IDs are not clamped.
const OUTPUT_LIMITS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^claude-(?:(?:fable|mythos)-5(?:-[12])?|opus-(?:4-[678]|5(?:-[56])?)|sonnet-(?:4-6|5(?:-[56])?)|haiku-5-5)(?:-\d{8})?$/, 128000],
  [/^claude-(?:opus-4-5|sonnet-4(?:-5)?|haiku-4-5)(?:-\d{8})?$/, 64000],
  [/^claude-opus-4(?:-1)?(?:-\d{8})?$/, 32000],
];
// These models reject any non-default temperature/top_p/top_k, and both
// temperature and top_p together even at their defaults, on every request.
const DEFAULT_SAMPLING_ONLY = /^claude-(?:(?:fable|mythos)-5(?:-[12])?|mythos-preview|opus-(?:4-[78]|5(?:-[56])?)|sonnet-5(?:-[56])?|haiku-5-5)(?:-\d{8})?$/;

/** Apply after any thinking injection, for every policy and transport. Only
 * removes or caps values the upstream rejects for this model; omitting a
 * sampling field is the provider default. */
export function normalizeModelParameters(payload: RewritePayloadView) {
  if (!isObject(payload)) return;
  const model = String(payload.model || "");
  if (DEFAULT_SAMPLING_ONLY.test(model)) {
    delete payload.temperature; delete payload.top_p; delete payload.top_k;
  } else if (thinkingActive(payload)) {
    // Thinking (including the template's injected thinking) requires top_k
    // unset, temperature 1 and top_p within [0.95, 1].
    delete payload.top_k;
    if (payload.temperature !== undefined && payload.temperature !== 1) delete payload.temperature;
    if (typeof payload.top_p === "number" && payload.top_p < 0.95) delete payload.top_p;
  }
  const limit = OUTPUT_LIMITS.find(([pattern]) => pattern.test(model))?.[1];
  if (limit && Number.isSafeInteger(payload.max_tokens) && payload.max_tokens! > limit) payload.max_tokens = limit;
  if (Array.isArray(payload.tools)) {
    // A toolset entry rejects `name`: member names are fixed by its type.
    payload.tools = payload.tools.map((tool) => {
      if (!toolsetName(tool) || !Object.hasOwn(tool as RewriteRecord, "name")) return tool;
      const { name: _name, ...entry } = tool as RewriteRecord;
      return entry;
    }) as RewritePayloadView["tools"];
  }
}

// Body features that the upstream only parses with their beta. The CC
// template's anthropic-beta replaces the caller's header, and passthrough
// sends none, so a beta the caller sent for a feature its body uses is
// carried over. Without the caller's beta the upstream's own 400 is returned;
// the field is never dropped.
const BODY_FEATURE_BETAS: ReadonlyArray<readonly [string, (payload: RewritePayloadView) => boolean]> = [
  ["task-budgets-", (payload) => isObject(payload.output_config) && Object.hasOwn(payload.output_config, "task_budget")],
  ["mid-conversation-output-config-", (payload) => Array.isArray(payload.messages)
    && payload.messages.some((message) => isObject(message) && message.role === "system" && Object.hasOwn(message, "output_config"))],
];

export function withCallerFeatureBetas(headers: Record<string, string>, payload: unknown, inboundHeaders: RewriteRecord | null | undefined, blockedFlags: string[] = []) {
  if (!isObject(payload)) return headers;
  const raw = inboundHeaders?.["anthropic-beta"];
  const caller = (Array.isArray(raw) ? raw.join(",") : String(raw ?? "")).split(",").map((item) => item.trim()).filter(Boolean);
  const outbound = (headers["anthropic-beta"] ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const blocked = new Set(blockedFlags);
  for (const [prefix, used] of BODY_FEATURE_BETAS) {
    if (!used(payload as RewritePayloadView) || outbound.some((beta) => beta.startsWith(prefix))) continue;
    outbound.push(...caller.filter((beta) => beta.startsWith(prefix) && !blocked.has(beta)));
  }
  if (outbound.length) headers["anthropic-beta"] = [...new Set(outbound)].join(",");
  return headers;
}

/** Copy of the request without thinking/redacted_thinking history, for the
 * retry_without_thinking policy after an invalid-signature rejection. The
 * API accepts removing every thinking block; an assistant message left with
 * no content is dropped. */
export function stripThinkingHistory<T>(payload: T): T {
  if (!isObject(payload) || !Array.isArray(payload.messages)) return payload;
  const messages = payload.messages.flatMap((message) => {
    if (!isObject(message) || message.role !== "assistant" || !Array.isArray(message.content)) return [message];
    const content = message.content.filter((block) => !isObject(block) || !["thinking", "redacted_thinking"].includes(String(block.type)));
    if (content.length === message.content.length) return [message];
    return content.length ? [{ ...message, content }] : [];
  });
  return { ...payload, messages } as T;
}

function applyThinkingContextManagement(payload: RewritePayloadView) {
  // Do not inject manual thinking (or raise max_tokens for its budget) into
  // a compatible forced-tool request that did not ask for thinking.
  if (forcedToolChoice(payload) && !thinkingActive(payload)) return;
  if (payload.thinking?.type === "between_tools") return;
  payload.context_management = { edits: [{ type: "clear_thinking_20251015", keep: "all" }] };
  // Anthropic rejects this edit strategy unless thinking is also enabled.
  // Preserve an explicit caller choice and only fill the minimum valid budget.
  if (!thinkingActive(payload)) {
    payload.thinking = adaptiveOnly(payload) ? { type: "adaptive" } : { type: "enabled", budget_tokens: 1024 };
  }
  const budget = Number(payload.thinking?.budget_tokens);
  if (payload.thinking?.type === "enabled" && (!Number.isSafeInteger(budget) || budget < 1024)) {
    payload.thinking!.budget_tokens = 1024;
  }
  const minimumOutput = (Number(payload.thinking?.budget_tokens) || 1024) + 1;
  if (!Number.isSafeInteger(payload.max_tokens) || payload.max_tokens! <= payload.thinking?.budget_tokens!) {
    payload.max_tokens = minimumOutput;
  }
}

function normalizeTemperature(payload: RewritePayloadView, options: NormalizedAccountOptions) {
  if (thinkingActive(payload)) {
    if (options.validate.normalizeTemperature) delete payload.temperature;
    return;
  }
  if (options.validate.normalizeTemperature) payload.temperature = 1;
  else if (options.validate.shapeAutoComplete && payload.temperature === undefined) payload.temperature = 1;
}

export function applyHeaderOverrides(headers: Record<string, string>, options: NormalizedAccountOptions, inbound: RewriteRecord | null | undefined, canonical: boolean, template: RewriteTemplateView | null | undefined) {
  const passthrough = options.clean.passthroughHeaders === true;
  if (passthrough && isObject(inbound)) {
    for (const [rawName, rawValue] of Object.entries(inbound)) {
      const name = rawName.toLowerCase();
      if (SENSITIVE_HEADERS.has(name) || rawValue === undefined) continue;
      if (options.clean.ccHeaders && (name.startsWith("x-stainless-") || name.startsWith("x-claude-code-") || ["user-agent", "anthropic-version", "anthropic-beta", "x-app", "anthropic-dangerous-direct-browser-access"].includes(name))) continue;
      headers[name] = Array.isArray(rawValue) ? rawValue.join(", ") : String(rawValue);
    }
  }
  if (canonical) {
    for (const [name, value] of Object.entries(ccTemplateHeaders(template))) {
      if (!value) continue;
      headers[name.toLowerCase()] = value;
    }
  }
  const override = (name: string, value: unknown) => {
    if (!isObject(value) || value.mode === "omit") return;
    // An explicit empty UA suppresses transport defaults (curl/node/Go).
    if (value.mode === 'remove' && name === 'user-agent') { headers[name] = ''; return; }
    if (value.mode === "passthrough") {
      const incoming = Object.entries(inbound ?? {}).find(([key]) => key.toLowerCase() === name)?.[1];
      if (incoming !== undefined) headers[name] = Array.isArray(incoming) ? incoming.join(", ") : String(incoming);
      else delete headers[name];
      return;
    }
    if (value.mode === "override") headers[name] = String(value.value ?? "");
    if (value.mode === "append" && headers[name]) headers[name] = `${headers[name]}, ${String(value.value ?? "")}`;
  };
  override("user-agent", options.override.userAgent);
  override("anthropic-version", options.override.anthropicVersion);
  override("anthropic-beta", options.override.anthropicBeta);
  if (isObject(options.override.extraHeaders)) {
    for (const [name, value] of Object.entries(options.override.extraHeaders)) {
      const lower = name.toLowerCase();
      if (SENSITIVE_HEADERS.has(lower)) continue;
      headers[lower] = String(value ?? "");
    }
  }
  return headers;
}

function cleanBeta(headers: Record<string, string>, options: NormalizedAccountOptions) {
  if (!headers["anthropic-beta"]) return;
  if (options.clean.ccBetaFlags && !options.canonicalCcMessages) delete headers["anthropic-beta"];
  if (!headers["anthropic-beta"]) return;
  const blocked = new Set(Array.isArray(options.clean.blockedAnthropicBetaFlags) ? options.clean.blockedAnthropicBetaFlags : []);
  headers["anthropic-beta"] = headers["anthropic-beta"].split(",").map((item) => item.trim()).filter((item) => item && !blocked.has(item)).join(",");
  if (!headers["anthropic-beta"]) delete headers["anthropic-beta"];
}

/**
 * Build the outbound request from an account and its persisted policy.
 *
 * The target's browser exposes these switches but not its gateway source. The
 * transformations below follow the shipped field descriptions and the
 * supplied CC request sample. Private Anthropic attestation is represented by
 * a deterministic local cch; its exact remote algorithm is not claimed.
 */
export function rewriteClaudeRequest({ payload, account, template: rawTemplate, inboundHeaders = {}, options: suppliedOptions = null, countTokens = false }: RewriteInput): RewriteResult {
  const template = rawTemplate as RewriteTemplateView | null | undefined;
  const canonical = Boolean(template) && Boolean(suppliedOptions ?? account?.options);
  const options = normalizeAccountOptions(suppliedOptions ?? account?.options ?? DEFAULT_ACCOUNT_OPTIONS);
  const body = clone(payload) as RewritePayloadView;
  assertCallerSystem(body);
  // Template-bound (OAuth) requests send the gateway template system and drop
  // the caller's: a system that does not open with the Claude Code identity
  // is rejected upstream with 429 rate_limit_error "Error" and no rate-limit
  // headers. Only unbound requests keep the caller's system.
  const callerSystem = !canonical && hasCallerSystem(body) ? clone(body.system) : undefined;
  if (callerSystem === undefined) body.system = gatewayFallbackSystem(template, account, body, options);
  // validate.strictContract (absent = off)
  // additionally skips automatic compatibility rewrites: sampling,
  // thinking, tool_choice, max_tokens, cache markers, field relocation and
  // anthropic-version reach the upstream unchanged, so its own 400s apply.
  const strict = canonical ? options.validate.strictContract === true : false;
  if (isObject(body) && !strict) relocateMisplacedRequestFields(body, body);
  if (!strict) normalizeThinkingToolChoice(body);
  const mapping = new Map<string, string>();
  let restoreKeys = false;
  let mode = "passthrough";

  if (canonical) {
    body.tools = convertOpenAiTools(body.tools, options) as RewritePayloadView["tools"];
    if (options.validate.aggressiveDisguise && !options.clean.thirdPartyAppCompat) {
      mode = "aggressive";
      // Templates describe a captured client; they are not an executor or the
      // registry of tools actually registered on this caller's computer.
      // Never advertise a template-only tool (including ToolSearch).
      if (!strict) applyThinkingContextManagement(body);
    } else {
      mode = options.clean.thirdPartyAppCompat ? "third_party" : "canonical";
      if (options.clean.thirdPartyAppCompat) {
        if (!strict) applyThinkingContextManagement(body);
        if (options.clean.thirdPartyToolNameRewrite !== false) {
          const rewritten = rewriteThirdPartyToolNames(body.tools);
          body.tools = rewritten.tools as RewritePayloadView["tools"];
          for (const [from, to] of rewritten.mapping) mapping.set(from, to);
        }
      } else if (options.clean.canonicalizeNonCCTools) {
        const canonicalized = canonicalizeTools(body.tools, template);
        body.tools = canonicalized.tools as RewritePayloadView["tools"];
        for (const [from, to] of canonicalized.mapping) mapping.set(from, to);
        // Only names are aliased; JSON Schema and arguments stay client-owned.
      }
      if (!strict && callerSystem === undefined) normalizeSystem(body, options);
    }
    if (options.clean.metadata) delete body.metadata;
    cleanThinking(body, options.clean.thinkingHistoryPolicy);
    if (options.clean.toolUseTrailing) truncateToolTrailing(body);
    rewriteToolChoice(body, mapping);
    reconcileToolReferences(body, mapping);
    // Historical tools no longer registered by the caller retain the existing
    // text fallback, without growing or changing the shared template.
    if (mode === "aggressive" && !strict) detachUnavailableToolReferences(body);
    if (!strict) {
      if (options.clean.forceCacheTtl5m) forceCacheTtl5m(body);
      if (options.clean.capCacheControl) capCacheControl(body);
      normalizeTemperature(body, options);
    }
  }
  if (!canonical) reconcileToolReferences(body);
  normalizeRequestProtocol(body, { keepEmptySystem: strict });
  if (isObject(body) && !strict) {
    relocateMisplacedRequestFields(body, body);
    // Anthropic rejects this beta field at the public Messages API root too.
    delete body.safeguards;
  }
  if (countTokens && isObject(body)) {
    const callerSuppliedMaxTokens = Object.hasOwn(payload ?? {}, "max_tokens");
    if (!callerSuppliedMaxTokens) delete body.max_tokens;
  }
  // Recover request fields before filling defaults. Otherwise a missing
  // top-level max_tokens becomes the model cap and hides the caller's value.
  if (canonical && !countTokens && !strict) normalizeMaxTokens(body, options);
  if (!strict) normalizeModelParameters(body);
  if (callerSystem !== undefined) body.system = callerSystem;

  const headers: Record<string, string> = {
    accept: "application/json",
    "content-type": "application/json",
    ...(body?.stream ? { "accept-encoding": "identity" } : {}),
  };
  if (canonical) applyHeaderOverrides(headers, options, inboundHeaders, true, template);
  cleanBeta(headers, options);
  withCallerFeatureBetas(headers, body, inboundHeaders, options.clean.blockedAnthropicBetaFlags);
  // The declared API version selects the upstream contract (2026-10-21
  // rejects sampling parameters on every model); keep the caller's.
  const callerVersion = inboundHeaders?.["anthropic-version"];
  if (strict && typeof callerVersion === "string" && callerVersion.trim()) headers["anthropic-version"] = callerVersion.trim();

  // Claude Code stamps every request with a per-process session id. The
  // captured template carries the placeholder, which strips to an empty value;
  // send a fresh UUID so upstream sees the same shape as the real client.
  if (canonical && !headers["x-claude-code-session-id"]) {
    headers["x-claude-code-session-id"] = randomUUID();
  }

  return { payload: body, headers, toolMapping: mapping, restoreKeys, mode, rewritten: canonical };
}

function restoreObject(value: unknown, mapping: ToolMapping, restoreKeys: boolean): unknown {
  if (Array.isArray(value)) return value.map((item) => restoreObject(item, mapping, restoreKeys));
  if (!isObject(value)) return value;
  const next = { ...value };
  if (next.type === "tool_use" && typeof next.name === "string" && next.toolset_name == null) {
    const original = mapping.get(next.name);
    if (original) next.name = original;
  }
  if (next.type === 'tool_reference' && typeof next.tool_name === 'string') {
    const original = mapping.get(next.tool_name);
    if (original) next.tool_name = original;
  }
  if (restoreKeys && next.type === "tool_use" && isObject(next.input)) {
    next.input = Object.fromEntries(Object.entries(next.input).map(([key, item]) => [camelCaseKey(key), restoreObject(item, mapping, restoreKeys)]));
  }
  for (const [key, item] of Object.entries(next)) {
    if (key === "input" || key === "content") continue;
    if (isObject(item) || Array.isArray(item)) next[key] = restoreObject(item, mapping, restoreKeys);
  }
  if (Array.isArray(next.content) || next.type === 'tool_search_tool_result' && isObject(next.content)) next.content = restoreObject(next.content, mapping, restoreKeys);
  return next;
}

export function restoreClaudeResponse(body: unknown, mapping: ToolMapping | null | undefined, restoreKeys = false): unknown {
  if (!mapping?.size || !isObject(body)) return body;
  return restoreObject(body, mapping, restoreKeys);
}

/**
 * Restore tool names/keys line by line in SSE. Keep incomplete lines buffered
 * between chunks and flush the tail at stream end.
 */
export function createSseRestorer(mapping: ToolMapping | null | undefined, restoreKeys = false) {
  let buffer = "";
  const map = mapping ?? new Map<string, string>();
  const restoreLine = (line: string) => {
    if (!line.startsWith('data:')) return line;
    const raw = line.slice(5).trim();
    if (!raw || raw === '[DONE]') return line;
    try { return `data: ${JSON.stringify(restoreClaudeResponse(JSON.parse(raw), map, restoreKeys))}`; }
    catch { return line; }
  };
  return {
    push(chunk: unknown) {
      buffer += String(chunk);
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      const output = lines.map(restoreLine).join("\n");
      return output + (lines.length ? "\n" : "");
    },
    flush() {
      if (!buffer) return "";
      const value = buffer;
      buffer = "";
      return restoreLine(value);
    },
    get active() { return map.size > 0; },
  };
}
