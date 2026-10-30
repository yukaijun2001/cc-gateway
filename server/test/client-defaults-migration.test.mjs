import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import * as yaml from '../dist/domain/tls-profile-yaml.js';
import * as profiles from '../dist/domain/tls-profiles.js';
import * as payload from '../dist/domain/cc-template-payload.js';
import * as bundled from '../dist/domain/bundled-client-defaults.js';
import * as catalog from '../dist/domain/target-catalog.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/client-defaults-before-typescript.json', import.meta.url), 'utf8'));
const original = {}, originalUrls = {};
for (const name of ['tls-profile-yaml', 'tls-profiles', 'cc-template-payload', 'target-catalog', 'bundled-client-defaults']) {
  const originalLocation = new URL(`../compat/backend/${name}.mjs`, import.meta.url);
  const requireOriginal = createRequire(new URL('../../src/package.json', import.meta.url));
  let source = frozen[name].replaceAll('import.meta.url', JSON.stringify(originalLocation.href))
    .replaceAll('../fixtures/', '../../../src/fixtures/');
  source = source.replace(/from (['"])([^'"]+)\1/g, (text, quote, specifier) => {
    const dependency = specifier.match(/^\.\/([^/]+)\.mjs$/)?.[1];
    if (originalUrls[dependency]) return `from ${JSON.stringify(originalUrls[dependency])}`;
    if (specifier.startsWith('.')) return `from ${JSON.stringify(new URL(specifier, originalLocation).href)}`;
    if (specifier.startsWith('node:')) return text;
    return `from ${JSON.stringify(new URL('file://' + requireOriginal.resolve(specifier)).href)}`;
  });
  originalUrls[name] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  original[name] = await import(originalUrls[name]);
}
const migrated = { 'tls-profile-yaml': yaml, 'tls-profiles': profiles, 'cc-template-payload': payload, 'bundled-client-defaults': bundled, 'target-catalog': catalog };
const now = Date.parse('2026-10-29T16:00:00.000Z');
async function outcome(callback) {
  try { return { value: await callback() }; }
  catch (error) { return { error: { name: error.name, message: error.message, code: error.code, status: error.status, keys: Object.keys(error) } }; }
}
async function compare(module, name, input = []) {
  const results = [];
  for (const implementation of [original[module], migrated[module]]) {
    const args = structuredClone(input);
    const result = await outcome(() => implementation[name](...args));
    results.push({ result, args });
  }
  assert.deepEqual(results[1], results[0], `${module}.${name}`);
  return results[1];
}

test('client defaults migration preserves fixture bytes, exported constants, UUIDs and isolated payload copies', async () => {
  for (const name of Object.keys(migrated)) {
    assert.deepEqual(Object.keys(migrated[name]), Object.keys(original[name]));
    for (const key of Object.keys(migrated[name])) if (typeof migrated[name][key] !== 'function') {
      assert.deepEqual(migrated[name][key], original[name][key]);
      assert.equal(Object.isFrozen(migrated[name][key]), Object.isFrozen(original[name][key]));
    }
  }
  for (const name of ['suppliedCcTemplatePayload', 'suppliedCcTemplateHeaders', 'cliproxyApiCcTemplatePayload']) await compare('cc-template-payload', name);
  const changed = payload.suppliedCcTemplatePayload(); changed.tools.length = 0; changed.system_blocks.push({ text: 'changed' });
  assert.notDeepEqual(changed, payload.suppliedCcTemplatePayload());
  const configured = payload.cliproxyApiCcTemplatePayload(); configured.config.headers['User-Agent'] = 'changed';
  assert.notEqual(payload.cliproxyApiCcTemplatePayload().config.headers['User-Agent'], 'changed');
});

test('TLS YAML migration preserves valid aliases, comments, metadata, scalar IDs and exact source strings', async () => {
  const valid = [
    'name: Test\n', 'description: null\n', 'client: {name: captured}\n', 'fingerprint: {ja3n: abc, ja4: def}\n',
    '# cipher_suites: [4865, 4866]\nname: Captured\n', '# cipher_suites: [broken\nname: Captured\n',
    'name: x\ncipher_suites: [4865]\n# cipher_suites: [4866]\n',
    'supported_groups: [{id: 0x11ec, name: PQ}, {id: "29", name: x25519}]\nkey_share: [{group: 29, length: 32}]\nclient_hello: {alpn: [" h2 ", http/1.1], supported_versions: ["0x0304"], psk_modes: [1], grease: false}\n',
    'name: preserved\nclient: {metadata: [1, false, null]}\nfingerprint: {ja3n: "n", ja4: "j"}\nja3n_string: "raw"\n',
  ];
  for (const profile of [profiles.SUPPLIED_CLAUDE_CODE_TLS_PROFILE, profiles.CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE, profiles.CLIPROXYAPI_OAUTH_TLS_PROFILE]) valid.push(profile.config_yaml);
  for (const text of valid) {
    await compare('tls-profile-yaml', 'parseTlsProfileYaml', [text]);
    for (const patch of [{}, { is_default: true }, { name: 'Edited' }, { curves: [29, 23] }, { alpn_protocols: ['http/1.1'] }, { extensions: [] }]) await compare('tls-profile-yaml', 'mergeTlsProfileYaml', [text, patch]);
  }
  for (const profile of [{}, { name: 'Example', enable_grease: false }, { config_yaml: '  # retained\nname: x\n' }, { config_yaml: '' }, { cipher_suites: ['legacy-string'], extra: { foo: 'bar' } }]) await compare('tls-profile-yaml', 'tlsProfileYamlFor', [profile]);
});

test('TLS YAML migration preserves malformed input errors, resource budgets and integer validation', async () => {
  const invalid = [undefined, null, 1, {}, [], '', '   ', '[]', 'null', 'false', 'name: [broken', 'name: x\nname: y', 'unknown: 123', 'name: ""', 'name: 1', 'description: false', 'enable_grease: 1', 'client: 1', 'client_hello: []\nname: x', 'fingerprint: {ja3n: 1}', 'fingerprint: {ja4: false}', 'name: x\nloop: &self {next: *self}', 'name: x\ndeep: ' + '['.repeat(65) + '0' + ']'.repeat(65), 'name: x\nlarge: [' + Array(10001).fill(0).join(',') + ']', 'x'.repeat(256 * 1024 + 1)];
  for (const text of invalid) await compare('tls-profile-yaml', 'parseTlsProfileYaml', [text]);
  for (const field of yaml.TLS_YAML_ARRAY_FIELDS) {
    for (const item of ['null', 'false', '1', '{}', '"x"']) await compare('tls-profile-yaml', 'parseTlsProfileYaml', [`${field}: ${item}`]);
    for (const item of ['0', '65535', '-1', '65536', '1.5', 'true', 'null', '"0x1d"', '" 29 "', '"NaN"', '{id: 29}', '{group: "0x1d"}', '{other: 1}', '" h2 "']) await compare('tls-profile-yaml', 'parseTlsProfileYaml', [`${field}: [${item}]`]);
  }
  await compare('tls-profile-yaml', 'mergeTlsProfileYaml', [123, {}]);
});

test('TLS profile editor migration preserves field normalization, JA3, YAML precedence and reference counts', async () => {
  const cases = [undefined, null, [], 0, '', {}, { name: '  Name  ' }, { name: '' }, { description: '  desc ' }, { description: false }, { is_default: 'true' }, { enable_grease: 1 }, { config_yaml: 'name: YAML\ncipher_suites: [4865]\n', name: 'Ignored', cipher_suites: [1] }, { config_yaml: 'broken' }, { extra: { custom: true } }];
  for (const input of cases) for (const current of [null, {}, { name: 'Existing', description: 'Original', cipher_suites: [4865], config_yaml: 'name: Existing\ncipher_suites: [4865]\n', is_default: true }, { name: 'Legacy', enable_grease: 'invalid' }]) await compare('tls-profiles', 'tlsProfileInput', [input, current]);
  for (const field of profiles.TLS_PROFILE_ARRAY_FIELDS) for (const value of [undefined, null, [], [0, 65535], [-1], [65536], [1.5], ['29'], [' h2 '], [false], [{}], 'invalid']) await compare('tls-profiles', 'tlsProfileInput', [{ [field]: value }]);
  for (const profile of [null, undefined, {}, { cipher_suites: [4865, 4866], curves: [29, 23], point_formats: [0], extensions: [0, 10, 11] }, { cipher_suites: ['invalid'] }, profiles.SUPPLIED_CLAUDE_CODE_TLS_PROFILE]) {
    await compare('tls-profiles', 'ja3StringForProfile', [profile]); await compare('tls-profiles', 'ja3ForProfile', [profile]);
  }
  for (const profile of [{ id: 'x' }, { ...profiles.SUPPLIED_CLAUDE_CODE_TLS_PROFILE, is_builtin: true }]) await compare('tls-profiles', 'tlsProfileView', [profile, [{ tls_profile_id: profile.id }, { tls_profile_id: 'other' }]]);
  await compare('tls-profiles', 'tlsProfileReferenceCount', ['p', [null, {}, { tls_profile_id: 'p' }, { tls_profile_id: 'p' }]]);
  for (const template of [undefined, null, {}, { config: null }, { config: { headers: [] } }, { config: { headers: { Authorization: 'blocked', 'x-api-key': 'blocked', Host: 'blocked', 'Content-Length': 'blocked', 'X-Empty': '', 'X-Null': null, 'User-Agent': ' cli ', 'X-Boolean': false, 'X-Object': {} } } }]) await compare('cc-template-payload', 'ccTemplateHeaders', [template]);
});

test('bundled defaults migration preserves initialization, existing edits/defaults, UUID binding and idempotence', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const templateId = catalog.TARGET_CC_DISGUISE_TEMPLATE.id, cliproxyId = catalog.CLIPROXYAPI_CC_DISGUISE_TEMPLATE.id;
  const states = [undefined, null, 1, [], {}, { disguiseTemplates: 'legacy', tlsProfiles: null },
    { disguiseTemplates: [{ id: 'custom', is_default: true }] },
    { disguiseTemplates: [{ id: templateId, learned_at: null }] },
    { disguiseTemplates: [{ id: templateId, tools: [], system_blocks: [], config: {}, learned_at: 0 }] },
    { disguiseTemplates: [{ id: templateId, is_default: true, tls_profile_id: 'custom-tls' }], tlsProfiles: [{ id: 'custom-tls', is_default: true }] },
    { disguiseTemplates: [{ id: cliproxyId, config: { headers: { 'User-Agent': 'custom' } }, is_default: true }] },
    { disguiseTemplates: [{ id: cliproxyId, config: {} }] },
    { tlsProfiles: [{ id: profiles.SUPPLIED_CLAUDE_CODE_TLS_PROFILE_ID, config_yaml: '', is_default: false, curves: [23] }] },
    { tlsProfiles: [{ id: profiles.CLIPROXYAPI_CLAUDE_CODE_TLS_PROFILE_ID, config_yaml: 'custom', is_default: true }] },
  ];
  for (const state of states) {
    await compare('bundled-client-defaults', 'installBundledClientDefaults', [state]);
    for (const options of [{}, { templateId }, { templateId, preserveExistingDefault: true }, { timestamp: 'fixed-time' }]) await compare('tls-profiles', 'installSuppliedClaudeCodeTlsProfile', [state, options]);
    await compare('tls-profiles', 'installCliproxyApiTlsProfiles', [state, { templateId }]);
  }
  for (const implementation of [original['bundled-client-defaults'], bundled]) {
    const state = {};
    const first = implementation.installBundledClientDefaults(state);
    const snapshot = structuredClone(state);
    const second = implementation.installBundledClientDefaults(state);
    assert.deepEqual(state, snapshot);
    assert.equal(second.templateInserted, false); assert.equal(second.tlsProfileInserted, false); assert.equal(second.cliproxyTemplateInserted, false);
    assert.equal(first.template, second.template); assert.equal(second.template, state.disguiseTemplates[0]);
    assert.equal(second.tlsProfile, state.tlsProfiles[0]); assert.equal(state.disguiseTemplates.length, 2); assert.equal(state.tlsProfiles.length, 3);
  }
});
