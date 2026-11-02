import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as current from '../dist/domain/cc-request-rewrite.js';
import { suppliedCcTemplatePayload, cliproxyApiCcTemplatePayload } from '../dist/domain/cc-template-payload.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/cc-request-rewrite-before-typescript.json', import.meta.url), 'utf8'))['cc-request-rewrite'];
const location = new URL('../compat/backend/cc-request-rewrite.mjs', import.meta.url);
const source = frozen.replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`);
const baseline = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const template = { tools: [{ name: 'Read', input_schema: { type: 'object' } }], system_blocks: [{ type: 'text', text: 'sample instruction', cache_control: { type: 'ephemeral', ttl: '1h' } }], config: { headers: { 'User-Agent': 'sample/1', 'Anthropic-Beta': 'keep, redact-thinking-2026-02-12', 'x-claude-code-session-id': 'fixed-session' } } };
const payload = { model: 'claude-sonnet-4-5', max_tokens: 32, messages: [{ role: 'user', content: 'hello' }] };
function outcome(callback) { try { return { value: callback() }; } catch (error) { return { error: { name: error.name, message: error.message } }; } }
function comparable(result) {
  const copy = structuredClone(result);
  const session = copy.value?.headers?.['x-claude-code-session-id'];
  if (typeof session === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(session)) copy.value.headers['x-claude-code-session-id'] = '<fresh UUID>';
  return copy;
}
function withoutCountTokenLimit(result) {
  if (result?.value?.payload && Object.hasOwn(result.value.payload, 'max_tokens')) {
    const payload = { ...result.value.payload };
    delete payload.max_tokens;
    return { ...result, value: { ...result.value, payload } };
  }
  return result;
}
function compare(input) {
  const before = structuredClone(input);
  const a = outcome(() => baseline.rewriteClaudeRequest(input));
  const b = outcome(() => current.rewriteClaudeRequest(input));
  assert.deepEqual(comparable(b), comparable(a));
  assert.deepEqual(input, before, 'request/account/template must not be mutated');
  return b.value;
}

// Four policy paths, captured bundled defaults and exceptions are compared to
// the frozen implementation, not to a reimplementation of its rules.
test('CC rewrite migration preserves passthrough, aggressive, canonical and third-party modes', () => {
  for (const selected of [undefined, null, template, suppliedCcTemplatePayload(), cliproxyApiCcTemplatePayload()]) {
    for (const options of [undefined, null, {}, { validate: { aggressiveDisguise: false } }, { clean: { thirdPartyAppCompat: true } }, { clean: { thirdPartyAppCompat: true, thirdPartyToolNameRewrite: false } }]) {
      for (const account of [undefined, {}, { id: 'a', account_uuid: 'uuid', options: {} }]) {
        compare({ payload: { ...payload, stream: true, metadata: { id: 'keep?' }, system: 'caller' }, template: selected, options, account });
      }
    }
  }
  for (const raw of [null, undefined, false, 'text', [], { messages: [] }]) for (const options of [null, {}]) compare({ payload: raw, template, options });
  const result = compare({ payload, template, options: {} });
  assert.equal(result.mode, 'aggressive'); assert.equal(result.payload.thinking.budget_tokens, 1024); assert.equal(result.payload.max_tokens, 1025);
});

test('CC rewrite preserves thinking, max tokens, temperatures, count tokens and history policies', () => {
  for (const thinking of [undefined, { type: 'disabled' }, { type: 'enabled', budget_tokens: 32 }, { type: 'enabled', budget_tokens: 4096 }, { type: 'adaptive' }]) {
    for (const max_tokens of [undefined, 0, 32, 4096, 100000, '1200']) for (const countTokens of [false, true]) {
      for (const validate of [{}, { aggressiveDisguise: false }, { aggressiveDisguise: false, normalizeTemperature: false, shapeAutoComplete: false }]) {
        const input = { payload: { ...payload, thinking, max_tokens, temperature: .2 }, template, options: { validate, clean: { passthroughMaxTokens: false } }, countTokens };
        if (countTokens) {
          const before = structuredClone(input);
          assert.deepEqual(withoutCountTokenLimit(outcome(() => current.rewriteClaudeRequest(input))), withoutCountTokenLimit(outcome(() => baseline.rewriteClaudeRequest(input))));
          assert.deepEqual(input, before, 'request/account/template must not be mutated');
        } else compare(input);
      }
    }
  }
  const messages = [{ role: 'assistant', content: [
    { type: 'thinking', thinking: 'no signature' }, { type: 'thinking', signature: 'signature' }, { type: 'redacted_thinking' }, { type: 'redacted_thinking', data: 'data' },
    { type: 'tool_use', name: 'Read', input: {} }, { type: 'text', text: 'tail' },
  ] }];
  for (const thinkingHistoryPolicy of ['preserve', 'legacy_cleanup', 'unknown']) for (const toolUseTrailing of [false, true]) {
    compare({ payload: { ...payload, messages }, template, options: { validate: { aggressiveDisguise: false }, clean: { thinkingHistoryPolicy, toolUseTrailing } } });
  }
});

test('CC rewrite preserves system rules, invalid persisted regex, cap, cache priority and billing header modes', t => {
  const oldMode = process.env.CLAUDE_CC_BILLING_MODE; const oldSecret = process.env.CLAUDE_CC_ATTESTATION_SECRET;
  t.after(() => { if (oldMode === undefined) delete process.env.CLAUDE_CC_BILLING_MODE; else process.env.CLAUDE_CC_BILLING_MODE = oldMode; if (oldSecret === undefined) delete process.env.CLAUDE_CC_ATTESTATION_SECRET; else process.env.CLAUDE_CC_ATTESTATION_SECRET = oldSecret; });
  const rules = [{ find: 'replace', replace: 'replacement' }, { regex: true, find: 'HELLO', replace: 'hi', flags: 'gi' }, { regex: true, find: '(', replace: '' }, { find: 'disabled', replace: 'bad', enabled: false }, { find: '', replace: 'bad' }, { find: 'literal', replace: 3, flags: 'invalid' }].map(JSON.stringify).join('\n') + '\nnot JSON';
  for (const system of ['replace HELLO literal disabled', ['HELLO', { type: 'text', text: 'replace' }, { type: 'image', source: 'preserve' }], null]) for (const normalizeSystemToBlocks of [false, true]) for (const systemText of [false, true]) {
    compare({ payload: { ...payload, system }, template, options: { validate: { aggressiveDisguise: false }, clean: { systemRewriteRules: rules, normalizeSystemToBlocks, systemText } } });
  }
  const manyRules = Array.from({ length: 40 }, (_, i) => JSON.stringify({ find: `tag${i};`, replace: `done${i};` })).join('\n');
  const capped = compare({ payload: { ...payload, system: 'tag31;tag32;' }, template, options: { validate: { aggressiveDisguise: false }, clean: { systemRewriteRules: manyRules } } });
  assert.equal(capped.payload.system[0].text, 'done31;tag32;');
  const cache = i => ({ type: 'text', text: String(i), cache_control: { type: 'ephemeral', ttl: '1h' } });
  for (const capCacheControl of [false, true]) for (const forceCacheTtl5m of [false, true]) compare({ payload: { ...payload, messages: [{ role: 'user', content: [cache(1), cache(2), cache(3)] }], tools: [{ name: 'tool', ...cache(4) }], system: [cache(5), cache(6)] }, template, options: { validate: { aggressiveDisguise: false }, clean: { capCacheControl, forceCacheTtl5m } } });
  for (const mode of ['off', 'forge', 'unknown', ' FORGE ']) for (const header of ['', 'Anthropic-billing-header: fixed']) {
    process.env.CLAUDE_CC_BILLING_MODE = mode; process.env.CLAUDE_CC_ATTESTATION_SECRET = 'test-only';
    compare({ payload, template: { ...template, system_blocks: header ? [{ type: 'text', text: header }] : [] }, account: { id: 'a' }, options: {} });
  }
});

test('CC rewrite preserves canonical and compatibility tool names, nested schemas and response restoration', () => {
  const tools = [
    { type: 'function', function: { name: 'read', description: 'description', parameters: { type: 'object', properties: { filePath: { type: 'string' }, nestedThing: { type: 'array', items: { properties: { otherKey: { anyOf: [{ properties: { innerKey: { type: 'string' } } }] } } } } }, required: ['filePath'], $defs: { shared: { oneOf: [{ properties: { lowerKey: { type: 'string' } } }], allOf: [{ properties: { 'dash-key': {} } }] } } } } },
    { name: 'session_create', input_schema: { properties: { someKey: {} } } }, { name: 'BASH', input_schema: { type: 'object' } }, { name: 'third party' }, { name: 'third-party' }, { name: '' }, null,
  ];
  for (const thirdPartyAppCompat of [false, true]) for (const convertOpenAIFunctionTools of [false, true]) {
    const result = compare({ payload: { ...payload, tools }, template, options: { validate: { aggressiveDisguise: false }, clean: { canonicalizeNonCCTools: true, thirdPartyAppCompat, convertOpenAIFunctionTools } } });
    const body = { type: 'message', content: [...result.toolMapping.keys()].map(name => ({ type: 'tool_use', name, input: { file_path: 'a', nested_object: { another_key: 'preserved by legacy rule' } } })), nested: { type: 'tool_use', name: 'Read', input: { file_path: 'b' } } };
    const before = structuredClone(body);
    assert.deepEqual(current.restoreClaudeResponse(body, result.toolMapping, result.restoreKeys), baseline.restoreClaudeResponse(body, result.toolMapping, result.restoreKeys)); assert.deepEqual(body, before);
  }
  const shared = { properties: { someKey: {} } }; const schema = { properties: { first: shared, second: shared } }; schema.self = schema;
  compare({ payload: { ...payload, tools: [{ name: 'exec', input_schema: schema }] }, template, options: { validate: { aggressiveDisguise: false }, clean: { canonicalizeNonCCTools: true } } });
  for (const raw of [null, [], 'text', { content: [] }]) for (const map of [null, undefined, new Map(), new Map([['Read', 'read']])]) assert.deepEqual(current.restoreClaudeResponse(raw, map, true), baseline.restoreClaudeResponse(raw, map, true));
});

test('CC rewrite preserves sensitive-header filters, overrides, beta filtering and session UUID generation', () => {
  const inboundHeaders = { Authorization: 'do-not-forward', Cookie: 'do-not-forward', Host: 'do-not-forward', 'x-api-key': 'do-not-forward', 'X-Stainless-Lang': 'client', 'User-Agent': 'client', 'user-agent': 'lower', 'anthropic-beta': 'incoming,keep', 'x-other': ['one', 'two'], 'x-undefined': undefined };
  for (const mode of ['omit', 'passthrough', 'override', 'append', 'unknown']) for (const ccHeaders of [false, true]) for (const canonicalCcMessages of [false, true]) {
    compare({ payload, template, inboundHeaders, options: { canonicalCcMessages, clean: { passthroughHeaders: true, ccHeaders }, override: { userAgent: { mode, value: 'replacement' }, anthropicVersion: { mode, value: '2023-01-01' }, anthropicBeta: { mode, value: 'keep,blocked' }, extraHeaders: { authorization: 'do-not-forward', 'X-API-Key': 'do-not-forward', 'X-Extra': 7, 'x-empty': null } } } });
  }
  const simpleTemplate = { tools: [], system_blocks: [], config: { headers: { 'User-Agent': 'custom' } } };
  const first = current.rewriteClaudeRequest({ payload, template: simpleTemplate, options: {} }); const second = current.rewriteClaudeRequest({ payload, template: simpleTemplate, options: {} });
  assert.match(first.headers['x-claude-code-session-id'], /^[0-9a-f-]{36}$/); assert.notEqual(first.headers['x-claude-code-session-id'], second.headers['x-claude-code-session-id']);
  compare({ payload, template: simpleTemplate, options: {} });
});

test('CC rewrite relocates request-only fields found inside content before forwarding', () => {
  const misplaced = {
    model: 'claude-sonnet-5-5',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'hello', max_tokens: 2048, safeguards: { mode: 'standard' }, cache_control: { type: 'ephemeral', max_tokens: 8 } }] }],
    system: [{ type: 'text', text: 'instructions', safeguards: [{ type: 'cyber' }] }],
    tools: [{ name: 'Read', max_tokens: 16, input_schema: { type: 'object', properties: { path: { safeguards: true } } } }],
  };
  const result = current.rewriteClaudeRequest({ payload: misplaced, template: null, options: null });
  assert.equal(result.payload.max_tokens, 2048);
  assert.equal(Object.hasOwn(result.payload, 'safeguards'), false);
  assert.equal(JSON.stringify(result.payload).includes('safeguards'), false);
  assert.equal(JSON.stringify({ messages: result.payload.messages, system: result.payload.system, tools: result.payload.tools }).includes('max_tokens'), false);
  assert.equal(JSON.stringify({ messages: result.payload.messages, system: result.payload.system, tools: result.payload.tools }).includes('safeguards'), false);
  const preserved = current.rewriteClaudeRequest({ payload: { ...misplaced, max_tokens: 4096, safeguards: { mode: 'caller' } }, template: null, options: null });
  const normalized = current.rewriteClaudeRequest({ payload: misplaced, template, options: { validate: { aggressiveDisguise: false } } });
  assert.equal(normalized.payload.max_tokens, 2048);
  assert.equal(Object.hasOwn(normalized.payload, 'safeguards'), false);
  assert.equal(JSON.stringify({ messages: normalized.payload.messages, system: normalized.payload.system, tools: normalized.payload.tools }).includes('max_tokens'), false);
  assert.equal(preserved.payload.max_tokens, 4096);
  assert.equal(Object.hasOwn(preserved.payload, 'safeguards'), false);
  assert.equal(JSON.stringify(preserved.payload).includes('safeguards'), false);
});

test('CC rewrite preserves caller-only historical tools as text without expanding the template', () => {
  const localTool = 'mcp__rea__collect_adb_bugreport';
  const payload = {
    model: 'claude-sonnet-5-5',
    max_tokens: 128,
    tools: [{ name: 'Read', input_schema: { type: 'object' } }],
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', id: 'local-1', name: localTool, input: { serial: 'emulator-5554' } }, { type: 'tool_use', id: 'known-1', name: 'Read', input: { path: 'README.md' } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'local-1', content: 'bugreport.zip' }, { type: 'tool_result', tool_use_id: 'known-1', content: 'kept' }] },
    ],
  };
  const result = current.rewriteClaudeRequest({ payload, template, options: { validate: { aggressiveDisguise: true } } });
  assert.deepEqual(result.payload.tools.map(tool => tool.name), (template.tools ?? []).map(tool => tool.name));
  assert.equal(result.payload.messages[0].content[0].type, 'text');
  assert.equal(result.payload.messages[0].content[0].text.includes(`[unavailable local tool: ${localTool}]`), true);
  assert.equal(result.payload.messages[0].content[1].type, 'tool_use');
  assert.equal(result.payload.messages[0].content[1].name, 'Read');
  assert.equal(result.payload.messages[1].content.some(block => block.text === 'bugreport.zip'), true);
  assert.equal(result.payload.messages[1].content.find(block => block.tool_use_id === 'known-1').type, 'tool_result');
});

test('CC SSE restorer preserves CRLF, split JSON, non-data lines, invalid rows and final tail semantics', () => {
  const text = 'event: content_block_start\r\ndata: {"content_block":{"type":"tool_use","name":"Read","input":{"file_path":"a"}}}\r\n\r\ndata: invalid\ndata: [DONE]\n: comment\ndata: {"content":[{"type":"tool_use","name":"Bash"}]}';
  for (const mapping of [undefined, new Map(), new Map([['Read', 'read'], ['Bash', 'shell']])]) for (const restoreKeys of [false, true]) for (const split of [1, 3, 7, 48, 2000]) {
    const a = baseline.createSseRestorer(mapping, restoreKeys), b = current.createSseRestorer(mapping, restoreKeys);
    assert.equal(b.active, a.active);
    for (let i = 0; i < text.length; i += split) assert.equal(b.push(text.slice(i, i + split)), a.push(text.slice(i, i + split)));
    assert.equal(b.flush(), a.flush()); assert.equal(b.flush(), a.flush());
    assert.equal(b.push('\n'), a.push('\n'));
  }
});

test('CC rewrite normalizes missing tool_reference blocks against the final toolset', () => {
  const local = 'mcp__rea__collect_adb_bugreport';
  const sample = {
    model: 'claude-sonnet-4-5', max_tokens: 1200,
    tools: [{ name: 'ToolSearch', input_schema: { type: 'object' } }],
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', id: 'search-1', name: 'ToolSearch', input: { query: local } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'search-1', content: [{ type: 'tool_reference', tool_name: local }] }] },
    ],
  };
  const before = structuredClone(sample);
  const searchTemplate = { ...template, tools: [...template.tools, sample.tools[0]] };
  const result = current.rewriteClaudeRequest({ payload: sample, template: searchTemplate, options: { validate: { aggressiveDisguise: true } } });
  const resultBlock = result.payload.messages[1].content[0];
  assert.equal(resultBlock.type, 'tool_result');
  assert.equal(resultBlock.tool_use_id, 'search-1');
  assert.equal(resultBlock.content[0].type, 'text', "Tool reference 'mcp__rea__collect_adb_bugreport' not found in available tools");
  assert.match(resultBlock.content[0].text, /mcp__rea__collect_adb_bugreport/);
  assert.deepEqual(result.payload.tools, searchTemplate.tools);
  assert.deepEqual(sample, before);
});

test('tool_reference repair covers all rewrite modes and count_tokens without expanding the 11-tool template', () => {
  const local = 'mcp__rea__collect_adb_bugreport';
  const realTemplate = suppliedCcTemplatePayload();
  assert.equal(realTemplate.tools.length, 11);
  const tools = structuredClone(realTemplate.tools);
  assert.ok(tools.some(tool => tool.name === 'ToolSearch'));
  const sample = {
    model: 'claude-sonnet-4-5',
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', id: 'search', name: 'ToolSearch', input: { query: local, data: { type: 'tool_reference', tool_name: local } } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'search', content: [{ type: 'tool_reference', tool_name: local }, { type: 'tool_reference', tool_name: 'Read' }, { type: 'text', text: `plain ${local}` }] }] },
    ], tools,
  };
  for (const options of [{ validate: { aggressiveDisguise: true } }, { validate: { aggressiveDisguise: false } }, { clean: { thirdPartyAppCompat: true } }, null]) for (const countTokens of [false, true]) {
    const before = structuredClone(sample);
    const result = current.rewriteClaudeRequest({ payload: sample, template: options ? realTemplate : null, options, countTokens });
    const blocks = result.payload.messages[1].content[0].content;
    assert.equal(blocks.length, 1, `${result.mode}: references cannot be mixed with ordinary content`);
    assert.equal(blocks[0].type, 'tool_reference');
    assert.ok(result.payload.tools.some(tool => tool.name === blocks[0].tool_name));
    const siblings = result.payload.messages[1].content.slice(1);
    assert.ok(siblings.some(block => block.text?.includes(`[unavailable local tool: ${local}]`)));
    assert.ok(siblings.some(block => block.text === `plain ${local}`));
    assert.deepEqual(result.payload.messages[0].content[0].input, before.messages[0].content[0].input);
    assert.deepEqual(sample, before);
    assert.equal(result.payload.tools.length, 11);
  }
  assert.deepEqual(realTemplate.tools, tools);
});

test('server search results retain a valid typed reference array, including an empty search result', () => {
  const sample = {
    tools: [{ name: 'Read' }],
    messages: [{ role: 'assistant', content: [
      { type: 'server_tool_use', id: 'srv-1', name: 'tool_search_tool_regex', input: { pattern: '.*' } },
      { type: 'tool_search_tool_result', tool_use_id: 'srv-1', content: { type: 'tool_search_tool_search_result', tool_references: [{ type: 'tool_reference', tool_name: 'gone' }, { type: 'tool_reference', tool_name: 'Read' }] } },
      { type: 'tool_search_tool_result', tool_use_id: 'srv-2', content: { type: 'tool_search_tool_search_result', tool_references: [{ type: 'tool_reference', tool_name: 'gone' }] } },
    ] }],
  };
  current.reconcileToolReferences(sample);
  assert.deepEqual(sample.messages[0].content[1].content.tool_references, [{ type: 'tool_reference', tool_name: 'Read' }]);
  assert.deepEqual(sample.messages[0].content[2].content.tool_references, []);
  assert.equal(sample.messages[0].content[1].tool_use_id, 'srv-1');
});

test('available renamed tools keep references and call/result pairing instead of becoming unavailable', () => {
  const sample = {
    tools: [{ name: 'CompatTool' }],
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', name: 'original_tool', id: 'call-1', input: { untouched: true } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'call-1', content: [{ type: 'tool_reference', tool_name: 'original_tool' }] }] },
    ],
  };
  current.reconcileToolReferences(sample, new Map([['CompatTool', 'original_tool']]));
  assert.equal(sample.messages[0].content[0].name, 'CompatTool');
  assert.equal(sample.messages[1].content[0].tool_use_id, 'call-1');
  assert.deepEqual(sample.messages[1].content[0].content, [{ type: 'tool_reference', tool_name: 'CompatTool' }]);
});

test('detaching unavailable local calls preserves text, image, document and error results', () => {
  const image = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'test-image' } };
  const document = { type: 'document', source: { type: 'text', media_type: 'text/plain', data: 'report' } };
  const sample = { ...payload, messages: [
    { role: 'assistant', content: [{ type: 'tool_use', id: 'private-1', name: 'private_tool', input: { path: 'report' } }] },
    { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'private-1', is_error: true, content: [{ type: 'text', text: 'partial report' }, image, document] }] },
  ] };
  const result = current.rewriteClaudeRequest({ payload: sample, template, options: {} });
  const blocks = result.payload.messages[1].content;
  assert.match(blocks[0].text, /Tool returned an error/);
  assert.deepEqual(blocks.slice(1), [{ type: 'text', text: 'partial report' }, image, document]);
  assert.equal(result.payload.messages[0].content[0].type, 'text');
});

test('mixed search references are split without disrupting parallel tool-result ordering', () => {
  const sample = { tools: [{ name: 'Read' }], messages: [{ role: 'user', content: [
    { type: 'tool_result', tool_use_id: 'search-1', content: [{ type: 'tool_reference', tool_name: 'missing' }, { type: 'tool_reference', tool_name: 'Read' }, { type: 'text', text: 'context retained' }] },
    { type: 'tool_result', tool_use_id: 'parallel-2', content: 'other result' },
  ] }] };
  current.reconcileToolReferences(sample);
  const blocks = sample.messages[0].content;
  assert.equal(blocks[0].tool_use_id, 'search-1');
  assert.equal(blocks[1].tool_use_id, 'parallel-2');
  assert.deepEqual(blocks[0].content, [{ type: 'tool_reference', tool_name: 'Read' }]);
  assert.ok(blocks.slice(2).some(block => block.text === '[unavailable local tool: missing]'));
  assert.ok(blocks.slice(2).some(block => block.text === 'context retained'));
});
