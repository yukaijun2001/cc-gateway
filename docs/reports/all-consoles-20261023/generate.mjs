import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const reportDir = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(reportDir, '../../..');
const repoDir = path.resolve(projectDir, '..');
const targetFile = path.join(repoDir, 'artifacts/target-console-audit-20261023-192520/scripts/index-CSkK2mlg.js');
const partsDir = path.join(projectDir, 'src/source/parts');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// Decode only the selected real-target contract responses. Do not copy login
// tokens, account-pool records or provider body contents into the report.
const targetFormRaw = JSON.parse(await readFile(path.join(reportDir, 'target-account-form-evidence.json'), 'utf8'));
assert.equal(targetFormRaw.ok, true);
const targetFormEvidence = targetFormRaw.data;
const targetForm = targetFormEvidence.normalized_result;
const targetEvents = targetForm.events.items;
const targetRequests = targetEvents.filter(event => event.kind === 'request');
const targetResponses = targetEvents.filter(event => event.kind === 'response');
function selectedTargetResponse(pathname, method = 'GET', { allowRedacted = false } = {}) {
  const request = targetRequests.find(event => event.method === method && new URL(event.url.url).pathname === pathname);
  assert.ok(request, `Missing captured request: ${method} ${pathname}`);
  const response = targetResponses.find(event => event.transaction_id === request.transaction_id);
  const content = targetEvents.find(event => event.kind === 'network-content' && event.phase === 'response' && event.transaction_id === request.transaction_id);
  assert.equal(content?.body?.state, 'captured', `${pathname}: response body was not captured`);
  assert.equal(content.body.encoding, 'base64');
  if (!allowRedacted) assert.equal(content.body.redacted, false);
  const bytes = Buffer.from(content.body.content, 'base64');
  assert.equal(sha(bytes), content.body.sha256);
  assert.equal(bytes.length, content.body.bytes);
  return { url: request.url.url, method, status: response.status, transactionId: request.transaction_id, eventSequence: content.sequence, representation: content.body.representation, bodySha256: content.body.sha256, response: JSON.parse(bytes.toString('utf8')) };
}
const targetLogin = selectedTargetResponse('/api/auth/admin-login', 'POST', { allowRedacted: true });
assert.equal(targetLogin.response.user.role, 'vendor');
assert.equal(targetLogin.response.user.vendor_role, 'admin');
const targetContractChecks = ['/api/admin/groups', '/api/admin/cc-disguise-templates', '/api/admin/account-policy-templates'].map(pathname => selectedTargetResponse(pathname));
for (const check of targetContractChecks) assert.equal(check.status, 200);
const targetAuthWrites = targetRequests.filter(event => !['GET', 'HEAD', 'OPTIONS'].includes(event.method));
assert.ok(targetAuthWrites.every(event => event.method === 'POST' && ['/api/auth/admin-login', '/api/auth/refresh'].includes(new URL(event.url.url).pathname)), 'Unexpected target business write');
const targetFormAccessibility = targetForm.steps.at(-1).artifacts.accessibility.value.text;
assert.ok(targetFormAccessibility.includes('checkbox "wutong" [checked]'));
assert.ok(targetFormAccessibility.includes('option "使用默认模板（当前：cc-2.1.280-405）" [selected]'));
const targetFormContract = {
  schema: 'target-new-account-contract/v1',
  evidenceId: targetFormEvidence.evidence_id,
  target: 'http://47.252.8.139:38080',
  identity: `role=${targetLogin.response.user.role},vendor_role=${targetLogin.response.user.vendor_role}`,
  businessDataReadOnly: true,
  authenticationOnlyWrites: true,
  authenticationRequests: targetAuthWrites.map(event => ({ method: event.method, pathname: new URL(event.url.url).pathname })),
  accountCreateSubmitted: false,
  steps: targetForm.steps.length,
  completedSteps: targetForm.steps.filter(step => step.status === 'completed').length,
  completeness: targetForm.completeness,
  eventCoverage: {
    retained: targetForm.events.retained,
    dropped: targetForm.events.dropped,
    omissions: targetForm.events.omissions,
    requests: targetRequests.length,
    responses: targetResponses.length,
    finished: targetEvents.filter(event => event.kind === 'request-finished').length,
    unfinishedRequestIds: targetRequests.filter(event => !targetEvents.some(end => ['request-finished', 'request-failed'].includes(end.kind) && end.transaction_id === event.transaction_id)).map(event => event.transaction_id),
    unavailableResponseBodies: targetEvents.filter(event => event.kind === 'network-content' && event.phase === 'response' && event.body?.state === 'unavailable').map(event => ({ transactionId: event.transaction_id, url: targetRequests.find(request => request.transaction_id === event.transaction_id)?.url.url, reason: event.body.reason, allocationLimitBytes: event.body.limit_allocation_bytes, observedAllocationBytes: event.body.observed_allocation_bytes })),
  },
  checks: targetContractChecks,
  observations: [
    'Native new account step4 displays the default CC selection and a checked wutong group after dependencies load.',
    'The groups API says wutong.is_default=false; the default policy template references that group. Do not change the group flag to explain the selection.',
    'The original hint says the resolved CC template is saved at creation. No target creation was submitted, so persistence behavior is source-derived, not target-runtime verified.',
    'Opening before groups load produces the original dropped-group warning; this is retained in target-account-form-group-race-evidence.json.',
  ],
  limitations: [
    'Top-level capture is incomplete: the selected main JavaScript response body exceeded the provider body-redaction allocation budget. All three contract bodies above were captured and hash-checked; no retained request is unfinished.',
    'Playwright response-body bytes are provider API results, not verified wire bytes. The provider may use a credentialed follow-up load when CDP has no body; event links do not prove original-transaction byte provenance.',
    'Only the supplied vendor/admin identity was authenticated on the target. No private administrator policy, CC payload, server implementation or other-role write ACL is established.',
  ],
};
await writeFile(path.join(reportDir, 'target-account-form-contract.json'), JSON.stringify(targetFormContract, null, 2) + '\n');
// Reuse the pinned parser already in npm's cache; do not change the project dependencies.
const cacheParser = process.env.CONSOLE_AUDIT_ACORN || '/Users/yukaijun/.npm/_npx/e0a60961d6c2ec2a/node_modules/acorn/dist/acorn.js';
const acorn = createRequire(import.meta.url)(cacheParser);
assert.equal(acorn.version, '8.14.0');

const names = (await readdir(partsDir)).filter(name => /^\d{3}-.+\.js$/.test(name)).sort();
const chunks = [];
let lineOffset = 0;
const partLines = new Map();
for (const name of names) {
  const text = await readFile(path.join(partsDir, name), 'utf8');
  partLines.set(name, lineOffset);
  lineOffset += (text.match(/\n/g) || []).length;
  chunks.push(text);
}
const source = chunks.join('');
const targetHash = sha(await readFile(targetFile));
assert.equal(targetHash, '4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3');

const tree = acorn.parse(source, { ecmaVersion: 'latest', locations: true, sourceType: 'script' });
const calls = [];
const functionNode = node => node && ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type);
function walk(node, fn, parents = []) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach(child => walk(child, fn, parents));
  const next = typeof node.type === 'string' && functionNode(node) ? [...parents, node] : parents;
  if (typeof node.type === 'string') fn(node, next);
  for (const [key, value] of Object.entries(node)) if (key !== 'loc' && key !== 'start' && key !== 'end') walk(value, fn, next);
}
const property = (object, key) => object?.properties?.find(item => item.type === 'Property' && (item.key.name ?? item.key.value) === key)?.value;
const localBindings = new WeakMap();
const topBindings = new Map();
walk(tree, (node, parents) => {
  if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') {
    const scope = parents.at(-1);
    const bindings = scope ? (localBindings.get(scope) || new Map()) : topBindings;
    bindings.set(node.id.name, node.init);
    if (scope) localBindings.set(scope, bindings);
  }
  for (const scope of parents) {
    if (!localBindings.has(scope)) localBindings.set(scope, new Map());
    for (const param of scope.params || []) {
      if (param.type === 'AssignmentPattern' && param.left.type === 'Identifier') localBindings.get(scope).set(param.left.name, param.right);
    }
  }
});
function expressionVariants(node, scopes, seen = new Set(), expandIdentifiers = true) {
  if (!node) return [{ value: null, conditions: [] }];
  if (node.type === 'Literal') return [{ value: String(node.value), conditions: [] }];
  if (node.type === 'TemplateLiteral') {
  let value = '';
  for (let i = 0; i < node.quasis.length; i++) {
    value += node.quasis[i].value.cooked ?? node.quasis[i].value.raw;
      if (i < node.expressions.length) {
        const expr = node.expressions[i];
        let variants;
        if (expr.type === 'CallExpression' && expr.callee.type === 'Identifier') {
          const helper = [...scopes].reverse().map(scope => localBindings.get(scope)?.get(expr.callee.name)).find(Boolean) || topBindings.get(expr.callee.name);
          if (helper?.body?.type === 'TemplateLiteral' && (helper.type === 'ArrowFunctionExpression' || helper.type === 'FunctionExpression')) {
            const args = new Map((helper.params || []).map((param, index) => [param.name, expr.arguments[index]]));
            const body = helper.body;
            const chunks = [];
            for (let j = 0; j < body.quasis.length; j++) {
              chunks.push(body.quasis[j].value.cooked ?? body.quasis[j].value.raw);
              if (j < body.expressions.length) {
                const bodyExpr = body.expressions[j];
                chunks.push(bodyExpr.type === 'Identifier' && args.has(bodyExpr.name) ? '${' + source.slice(args.get(bodyExpr.name).start, args.get(bodyExpr.name).end) + '}' : '${' + source.slice(bodyExpr.start, bodyExpr.end) + '}');
              }
            }
            variants = [{ value: chunks.join(''), conditions: [] }];
          }
        }
        variants ||= expressionVariants(expr, scopes, seen, false);
        value += variants.length === 1 && !variants[0].conditions.length ? variants[0].value : '${' + source.slice(expr.start, expr.end) + '}';
      }
  }
    return [{ value, conditions: [] }];
  }
  if (node.type === 'ConditionalExpression') return [...expressionVariants(node.consequent, scopes, seen, expandIdentifiers).map(item => ({ ...item, conditions: [...item.conditions, source.slice(node.test.start, node.test.end)] })), ...expressionVariants(node.alternate, scopes, seen, expandIdentifiers).map(item => ({ ...item, conditions: [...item.conditions, `!(${source.slice(node.test.start, node.test.end)})`] }))];
  if (node.type === 'Identifier' && !seen.has(node.name)) {
    const init = [...scopes].reverse().map(scope => localBindings.get(scope)?.get(node.name)).find(Boolean) || topBindings.get(node.name);
    if (init && (expandIdentifiers || init.type === 'Literal' && typeof init.value === 'string' && init.value.startsWith('/'))) return expressionVariants(init, scopes, new Set([...seen, node.name]), expandIdentifiers);
  }
  return [{ value: '${' + source.slice(node.start, node.end) + '}', conditions: [] }];
}
function coordinate(line) {
  for (const name of names) {
    const start = partLines.get(name);
    const size = (chunks[names.indexOf(name)].match(/\n/g) || []).length;
    if (line > start && line <= start + size) return { part: name, partLine: line - start };
  }
  return { part: null, partLine: line };
}
walk(tree, (node, scopes) => {
  if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier') return;
  const callee = node.callee.name;
  if (!['Q', 'c4', 'fetch'].includes(callee)) return;
  let pathVariants = expressionVariants(node.arguments[0], scopes);
  if (callee === 'Q' && node.arguments[0]?.type === 'Identifier' && node.arguments[0].name === 'Nr') pathVariants = [{ value: '/admin/oauth-accounts', conditions: ['d'] }, { value: '/admin/oauth-accounts?${U.toString()}', conditions: ['!(d)'] }];
  if (callee === 'Q' && node.arguments[0]?.type === 'CallExpression' && node.arguments[0].callee.name === 'Vre') pathVariants = [{ value: '/admin/account-lifecycle?${new URLSearchParams({from:u.from,to:u.to}).toString()}', conditions: [] }];
  if (callee === 'Q' && node.arguments[0]?.type === 'TemplateLiteral' && source.slice(node.arguments[0].start, node.arguments[0].end).includes('${Hp}/latest')) pathVariants = [{ value: '/admin/outbound-proxies/test-runs/latest', conditions: [] }];
  if (callee === 'Q' && node.arguments[0]?.type === 'TemplateLiteral' && source.slice(node.arguments[0].start, node.arguments[0].end).includes('${Hp}/${x}?limit=1')) pathVariants = [{ value: '/admin/outbound-proxies/test-runs/${x}?limit=1', conditions: [] }];
  if (callee === 'Q' && node.arguments[0]?.type === 'TemplateLiteral' && source.slice(node.arguments[0].start, node.arguments[0].end).includes('${Hp}/${e}?states=')) pathVariants = [{ value: '/admin/outbound-proxies/test-runs/${e}?states=failed,slow,disabled&limit=500', conditions: [] }];
  const directFetch = callee === 'fetch';
  const refreshFetch = directFetch && node.arguments[0]?.type === 'TemplateLiteral' && source.slice(node.arguments[0].start, node.arguments[0].end).includes('/auth/refresh');
  if (directFetch && !pathVariants.some(variant => variant.value?.startsWith('/api/')) && !refreshFetch) return;
  const opts = node.arguments[1]?.type === 'ObjectExpression' ? node.arguments[1] : null;
  const methodValue = property(opts, 'method');
  let methodVariants = methodValue ? expressionVariants(methodValue, scopes) : [{ value: 'GET', conditions: [] }];
  const coord = coordinate(node.loc.start.line);
  const callSite = `call-${node.start}-${callee}`;
  for (const pathVariant of pathVariants) for (const methodVariant of methodVariants) {
    let pathExpression = pathVariant.value;
    if (pathExpression === null) continue;
    if (pathVariant.conditions.some(condition => methodVariant.conditions.includes(`!(${condition})`)) || methodVariant.conditions.some(condition => pathVariant.conditions.includes(`!(${condition})`))) continue;
    if (directFetch && pathExpression.startsWith('/api/')) pathExpression = pathExpression.slice(4);
    if (!directFetch && !pathExpression.startsWith('/api/') && pathExpression.includes('/api/')) continue;
    if (!directFetch && pathExpression.startsWith('/api/')) pathExpression = pathExpression.slice(4);
    const method = methodVariant.value === null ? 'UNKNOWN' : String(methodVariant.value).toUpperCase();
    calls.push({ callSite, method, methodExpression: methodValue ? source.slice(methodValue.start, methodValue.end) : null, path: pathExpression, pathExpression: source.slice(node.arguments[0].start, node.arguments[0].end), conditions: [...pathVariant.conditions, ...methodVariant.conditions], transport: directFetch ? 'fetch' : callee === 'c4' ? 'V-text' : 'V-json', line: node.loc.start.line, ...coord });
  }
});
const grouped = new Map();
for (const call of calls) {
  const key = `${call.method}\0${call.path}\0${call.transport}`;
  const existing = grouped.get(key) || { method: call.method, path: call.path, transport: call.transport, callSites: [] };
  existing.callSites.push({ part: call.part, line: call.line, partLine: call.partLine, callSite: call.callSite, pathExpression: call.pathExpression, methodExpression: call.methodExpression, conditions: call.conditions });
  grouped.set(key, existing);
}
assert.equal(new Set(calls.map(call => call.callSite)).size, 309, '301 JSON + 2 text calls + 5 public direct fetch + 1 refresh; wrapper fetch sites are deliberately not duplicate endpoints');
assert.equal(calls.filter(call => !call.path.startsWith('/')).length, 0, 'Every path must resolve to a known static path or path template');
const productBoundary = /^(?:\/(?:subscription|plans|me\/billing)(?:\/|$)|\/admin\/(?:plans|invoices|campaigns)(?:\/|$)|\/admin\/users\/[^/]+\/(?:subscriptions|balance\/adjust)(?:\/|$))/;
const billingEndpoints = [...grouped.values()].filter(item => productBoundary.test(item.path));
const rawSites = [...new Set(calls.map(call => call.callSite))];
const apiDoc = { schema: 'target-client-api-callsite-census/v1', evidence: 'Static AST call sites in the target browser bundle; no response/runtime claim. Conditional paths and methods are emitted as alternatives with source conditions; dynamic templates retain their source template. Query variants and local identifier names are not normalized into semantic server resources.', target: { url: 'http://47.252.8.139:38080/', bundle: '/assets/index-CSkK2mlg.js', sha256: targetHash, bytes: (await readFile(targetFile)).byteLength }, summary: { sourceCallExpressions: rawSites.length, methodPathTransportTuples: grouped.size, pathTemplates: new Set(calls.map(call => call.path)).size, unresolvedPathRoots: calls.filter(call => !call.path.startsWith('/')).length, billingContractTuples: billingEndpoints.length, productScopeDisabledTuples: 0 }, exclusions: ['Two fetch(`${Zw}${e}`) sites are the JSON/text wrapper transport implementation and do not add endpoint call sites.', 'The module-preload fetch(i.href) is an asset request, not an application API endpoint.'], endpoints: [...grouped.values()].sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method)) };
await writeFile(path.join(reportDir, 'api-calls.json'), JSON.stringify(apiDoc, null, 2) + '\n');
await writeFile(path.join(reportDir, 'backend-gaps.json'), JSON.stringify({ schema: 'local-backend-target-client-gaps/v1', scope: 'Static inspection of the active local server dispatch path plus the explicitly local contract test; no remote backend implementation or unobserved target write behavior is claimed.', disabledByProductScope: [], historicalProductScopeDisabledTuples: billingEndpoints.length, billingContracts: billingEndpoints, billingRecovery: {
  sources: ['src/backend/billing-service.mjs', 'src/backend/billing-http.mjs', 'src/backend/billing-expression.mjs', 'src/backend/extended-api.mjs', 'src/backend/admin-domains.mjs', 'src/backend/router.mjs'],
  status: 'Global product-scope disable removed; plan/subscription/billing methods and local persistence restored. The two formerly missing pricing endpoints now pass local HTTP contract checks. Local behavior is a reconstruction, not proof of private target backend implementation.',
  implementedContracts: [
    { method: 'GET', path: '/admin/invoices/billing-evaluation-failures', activeHttpStatus: 200, requiredClientFields: ['failures'], source: 'src/source/parts/330-Jte.js:256-318', implementation: 'Latest 100 non-deleted records from the persistent billingFailures collection.', targetRuntimeVerified: false },
    { method: 'POST', path: '/admin/invoices/model-pricing/preview', activeHttpStatus: 200, standaloneAdapterStatus: 200, requiredClientFields: ['cost', 'tier'], source: 'src/source/parts/330-Jte.js:328-386', implementation: 'Restricted expression interpreter for the visible v1 language subset, MTok units and target form example.', verifiedExample: { cost: 0.21, tier: 'standard' }, targetRuntimeVerified: false },
  ],
  localChoices: ['Missing token counts default to zero; absent len is derived from p+cr+cc+cc1h.', 'Request whitelist variables also accept a request. prefix.', 'Finite numeric/type validation and expression complexity limits are local implementation choices.', 'Public /plans uses the observed public catalog DTO even for authenticated administrators.'],
  gaps: ['Gateway settlement does not yet produce billingFailures records.', 'Expression evaluation beyond the language visible in the shipped form and precise target error semantics remain unknown.'],
  validation: { apiLog: 'local-api-contract-20261024.log', backendLog: 'local-backend-20261024.log', productionLog: 'local-production-20261024.log', inventoryRows: 263, expectedStatusPassed: 262, expectedNegative: 1, failed: 0, fieldAndStateChecksPassed: 36, fieldAndStateChecksTotal: 36 },
}, taskRecovery: {
  targetRuntimePrincipal: 'vendor / vendor_role=admin',
  runtimeEvidence: ['../../../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json', '../../../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json', '../../../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json', '../../../../artifacts/target-console-audit-20261023-192520/proxy-task-runtime-evidence.json'],
  reaFocusedEvidence: 'ev_b8464d9962545cf6f41be01095258a3cc558b09eaab70a68e0830cc68f6a42a8',
  proxyTests: {
    implementation: 'src/backend/proxy-test-runs.mjs',
    observed: ['Initial latest is exactly {run:null}.', 'POST selected empty run is 202, succeeded, zero counters, requested_by username, started_at null, completed_at=created_at.', 'Own run GET returns run/items/items_total; completed cancel returns unchanged run.', 'Failed import returns imported/failed/errors/tested and does not insert a proxy.'],
    reconstructed: ['Persistent nonempty task/item storage and owner-scoped conflict.', 'Actual proxy connectivity, selected/all/active/bound selection, bounded concurrency, cancellation, startup recovery.', 'Two-second confirmation before disabling a failed proxy, as described by the original client.'],
    gaps: ['No nonempty target task/item DTO has been observed.', 'Target private quality-test upstream latency/upload endpoints and implementation remain unknown; nonempty quality tasks fail explicitly and do not invent measurements.', 'Import currently verifies connectivity only; target UI also promises latency and upload-quality checks.'],
  },
  vendorUsage: {
    implementation: 'src/backend/vendor-usage-queries.mjs',
    observed: ['Vendor/admin can create and read its own task; unknown task403 does not prohibit the feature.', 'POST202 queued with no result; 24h TTL; owner conflict409; cancel boolean.', 'Completed aggregates use string cost/tokens, numeric requests/model_usage, Shanghai buckets, page_size100.'],
    reconstructed: ['Aggregation from actual local logs/usage with trace deduplication, exact decimal addition, parent-child owner scope, pagination and local worker recovery.'],
    gaps: ['Private target aggregation implementation and other roles\' full server ACL remain unobserved.'],
  },
  oauthDuplicateError: {
    source: ['src/source/parts/046-l4.js:16-24', 'src/source/parts/276-fee.js:189-228'],
    implementation: 'src/backend/extended-api.mjs',
    reconstructedContract: 'Response overwrite_allowed/existing/replace_mode are top-level: a0 assigns the whole response to Ia.detail, and fee reads the flags directly. Removed the local extra detail nesting and corrected the integration harness to use the original wrapper semantics.',
    validation: 'Original fee component opens its 确认替换 dialog and resubmits successfully against actual local HTTP.',
    targetRuntimeVerified: false,
  },
}, policyTemplateRecovery: {
  implementation: ['src/backend/account-policy-templates.mjs', 'src/backend/oauth-token-import.mjs', 'src/backend/extended-api.mjs'],
  sources: ['src/source/parts/165-yV.js:1-16', 'src/source/parts/167-J4.js:41-55', 'src/source/parts/169-hx.js:241-302', 'src/source/parts/170-zd.js:1-80', 'src/source/parts/273-ree.js:1-13', 'src/source/parts/276-fee.js:257-291', 'src/source/parts/298-ute.js:14-48'],
  focusedReaEvidence: 'ev_020cf267e51df393da9030de9da6e3edacd22c704da07fc4ec33fb304ee6f062',
  analysisScope: '8 selected files out of 619 inventoried, 611 unselected; static partial coverage, not recovered backend code.',
  observed: 'The real vendor/admin account receives metadata-only default-template rows with account_policy_visible=false.',
  reconstructed: [
    'Complete admin template DTO from the original Qr/La defaults and zd normalization; POST/PATCH use name/description/group_ids/policy/account_options.',
    'Shared import seam resolves policy_template_id (or local default), applies policy/options/groups and preserves explicit overrides.',
    'Captured metadata-only rows remain unchanged in storage by read projection; hidden vendors do not receive policy/rules/account_options.',
    'Original ute and fee components run against actual HTTP, including persistence and no retroactive mutation on template edit/delete.',
  ],
  localChoices: ['The target default template private policy/options could not be read; missing values use exact shipped client defaults.', 'Unknown selected template returns local 400 policy_template_not_found; exact target error DTO is unobserved.', 'Explicit policy fields override template values; explicit empty group_ids remains empty. The target backend precedence has not been runtime-verified.'],
  remainingGaps: ['Vendor/standard creation is visible in the original client but the current import seam still restricts it to admin or vendor/admin; target vendor/standard runtime ACL is unknown.', 'Other policy mutation ACL/error semantics outside the proven form flow still need target responses.'],
  validation: ['local-console-policy-20261024.log', 'browser/admin-policy-fixed-evidence.json', 'browser/template-editors-evidence.json'],
}, ccTemplateRecovery: {
  observedSummarySource: 'src/backend/target-catalog.mjs:TARGET_CC_DISGUISE_TEMPLATE',
  suppliedPayload: 'src/fixtures/cc-2.1.280-template-11tools.json',
  suppliedSha256: '941d4098fee03cad38652b0ea64f8fd96ef7385bfd7cdb1ab8a898e1920a7d50',
  implementation: ['src/backend/cc-template-payload.mjs', 'src/server.mjs:seedState', 'src/backend/extended-api.mjs:disguiseView/catalogApi'],
  sources: ['src/source/parts/317-Ote.js:40-74,120-141,199-225,418-466', 'src/source/parts/273-ree.js:17-29', 'src/source/parts/276-fee.js:318-327,353-363,1363-1375'],
  changes: ['Preserve the supplied 11 original tool schemas and 2 non-billing system blocks; filter only the billing-header block as described by the original editor.', 'Fill only untouched metadata seeds; preserve later manual template edits across restarts.', 'Add original bound_accounts DTO, calculate counts from actual arrays, include actual bound-account count in the admin list.', 'Clone with a fresh id/timestamps and source=cloned; previous id:undefined prevented insertion.'],
  defaultBinding: {
    implementation: 'src/backend/oauth-token-import.mjs:resolveCcTemplateId/importOAuthToken',
    sourceDerivedContract: 'The original native fee selector omits cc_template_id for the deployment default. The original hint says creation saves the resolved template. Resolve omitted/empty/null selectors to the concrete default ID inside the insertion/replacement transaction; retain explicit IDs. Later default changes do not rebind existing accounts.',
    localChoices: ['Unknown explicit IDs return local 400 cc_template_not_found; exact target error semantics have not been observed.', 'If no default exists, this seam saves null. The original native form prevents submission without a valid default or explicit template; other direct API behavior remains unobserved.'],
    validation: 'Original native vendor fee form through real local HTTP for default and explicit CC selection, preselected policy group, state-file persistence, default changes and template deletion/unbinding.',
    targetCreationRuntimeVerified: false,
  },
  targetFormRuntime: { evidence: targetFormContract.evidenceId, contractFile: 'target-account-form-contract.json', scope: 'Login/refresh only; all business requests read-only. Original native new-account step4 reached without submission.', observed: targetFormContract.observations, captureCompleteness: targetFormContract.completeness, eventCoverage: targetFormContract.eventCoverage },
  limitation: 'The payload is the user-provided request sample, not an independently recovered target private system/default payload. No extra environment text or tool schema was synthesized.',
  remainingGaps: ['ClaudeGateway.upstream forwards JSON.stringify(payload) without consuming cc_template_id, stored tools/system or account promptOverride/promptEnv options. Management/binding tests do not prove actual CC request rewriting.', 'Target per-request cc_version/cch attestation, placeholder substitution, inbound/profile UA rewriting and TLS transport semantics have not been recovered. The template description alone does not establish those private algorithms.'],
  validation: ['Original Ote component opens real HTTP detail, saves edits, clones, sets default and deletes/unbinds; fixture SHA and exact tool/system contents are asserted.', 'local-console-cc-binding-20261024.log', 'local-backend-cc-binding-20261024.log', 'local-api-cc-binding-20261024.log', 'local-source-cc-binding-20261024.log', 'local-fresh-cc-binding-20261024.log'],
}, dependencyAndStubFamilies: [
  { family: 'CC-bound native upstream requests', source: 'src/backend/claude-gateway.mjs:218-243,323', behavior: 'Account/template management and binding are implemented, but upstream forwards the inbound payload without applying the stored CC template or request compatibility transformations. Private target rewriting/attestation behavior remains unobserved.' },
  { family: '/admin/docker-console/:id/*', source: 'src/backend/new-build-api.mjs:138', behavior: 'Reads advertise available=false; session/container/terminal mutations return 503 dependency_unavailable.' },
  { family: '/admin/claude-openai-model-mappings', source: 'src/backend/new-build-api.mjs:168', behavior: 'POST/PUT/PATCH/DELETE explicitly return 409 feature_unavailable.' },
  { family: '/admin/oauth-accounts/api-key', source: 'src/backend/extended-api.mjs:237', behavior: 'Explicit 404 feature_disabled; original target creation form exposes this mode.' },
  { family: '/admin/oauth-accounts/:id/reauthorize/:runId', source: 'src/backend/new-build-api.mjs:247', behavior: 'Run polling always rejects not_found because local deployment never starts that kind of run.' },
  { family: '/admin/outbound-proxies/test-runs/:id (quality only)', source: 'src/backend/proxy-test-runs.mjs', behavior: 'Connectivity task lifecycle is implemented. Nonempty quality runs fail explicitly because target private speed-test endpoints are unknown; no invented throughput or quality marking.' },
  { family: '/clients/:id/ips', source: 'src/backend/new-build-api.mjs:262', behavior: 'Always returns ips=[], total=0, recorded=false; no per-client source IP data collection.' },
  { family: '/admin/alerts/channels/:id/test and /admin/alerts/deliveries/:id/retry', source: 'src/backend/monitoring-api.mjs:667', behavior: 'Delivery adapter not configured, creates failed local delivery records instead of actual delivery.' },
  { family: '/admin/kibana/session', source: 'src/backend/monitoring-api.mjs:849', behavior: 'Not configured, null session_id; original client attempts to open Kibana session.' },
  { family: '/admin/system/components', source: 'src/backend/monitoring-api.mjs:852', behavior: 'TLS/PostgreSQL/Redis statuses are fixed not_configured in this dispatch branch.' },
  { family: 'OAuth authorize/exchange/refresh/identity, Kafka producer and license verification', source: 'src/backend/integrations.mjs:42', behavior: 'Actual configurable adapter code exists, but unconfigured dependencies return not_configured; needs separate configured integration validation.' },
], inactiveFallbackFiles: ['src/backend/admin-domains.mjs and src/backend/router.mjs are imported by standalone backend tests, not by src/server.mjs. Their no-op branches are not evidence that the active HTTP server uses them.'] }, null, 2) + '\n');

const routePart = await readFile(path.join(partsDir, '616-Mbe.js'), 'utf8');
const navPart = await readFile(path.join(partsDir, '071-G9.js'), 'utf8');
const code = { n: { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }, p: { useEffect() {}, useState: value => [typeof value === 'function' ? value() : value, () => {}] }, Or: () => () => {}, u4: () => () => {} };
const routeRefs = new Set([...routePart.matchAll(/n\.jsx\(([A-Za-z_$][\w$]*),/g), ...routePart.matchAll(/n\.jsxs\(([A-Za-z_$][\w$]*),/g)].map(match => match[1]));
for (const name of routeRefs) code[name] ??= name;
code.Lt = 'Route';
code.Ma = 'Navigate';
const context = vm.createContext(code);
vm.runInContext(navPart, context, { timeout: 1000 });
vm.runInContext(routePart, context, { timeout: 1000 });
const routeTree = vm.runInContext('Mbe()', context, { timeout: 1000 });
const routes = [];
function collect(node, parents = []) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach(child => collect(child, parents));
  const isRoute = node.type === 'Route';
  const elementType = node.props?.element?.type;
  const gates = ['kbe', 'Nbe', 'Ebe', 'Dbe', 'Obe', 'Abe', 'Tbe', 'Pbe'];
  const chain = isRoute && gates.includes(elementType) ? [...parents, elementType] : parents;
  if (isRoute && typeof node.props?.path === 'string') {
    const partLine = routePart.split('\n').findIndex(line => line.includes(`path: "${node.props.path}"`)) + 1;
    const absoluteLine = partLines.get('616-Mbe.js') + partLine;
    routes.push({ path: node.props.path, element: elementType, parentGuards: chain.filter(name => name !== elementType), gate: gates.includes(elementType) ? elementType : null, redirect: node.props.element?.props?.to ?? null, replace: node.props.element?.props?.replace ?? false, coordinate: { part: '616-Mbe.js', partLine, prettyLine: absoluteLine } });
  }
  for (const value of Object.values(node.props || {})) collect(value, chain);
}
collect(routeTree);
assert.equal(new Set(routes.map(route => route.path)).size, routes.length);
await writeFile(path.join(reportDir, 'routes.json'), JSON.stringify({ schema: 'target-client-route-tree/v1', evidence: 'Route objects evaluated from the exact target bundle parts with inert JSX/router shims; route access below is client-guard logic, not backend authorization.', targetSha256: targetHash, explicitRouteCount: routes.length, wildcardFallback: routes.find(route => route.path === '*') || null, routes }, null, 2) + '\n');

const user = { role: 'user' };
const accountViewer = { role: 'account_viewer' };
const vendorAdmin = { role: 'vendor', vendor_role: 'admin' };
const vendorStandard = { role: 'vendor', vendor_role: 'standard' };
const admin = { role: 'admin' };
function menu(actor, view) { return vm.runInContext(`tK(${JSON.stringify(actor)}, ${JSON.stringify(view)}, {openaiFeaturesEnabled:false})`, context, { timeout: 1000 }).flatMap(group => group.items.map(item => ({ path: item.path, label: item.label, group: group.title }))); }
for (const name of ['613-kbe.js', '614-Nbe.js', '615-Pbe.js']) vm.runInContext(await readFile(path.join(partsDir, name), 'utf8'), context, { timeout: 1000 });
context.n.jsx = (type, props) => ({ type, props });
context.mc = 'Outlet';
context.Ma = 'Navigate';
let activeUser;
context.Or = () => ({ user: activeUser, loading: false });
const guardPass = (guard, actor) => {
  activeUser = actor;
  return vm.runInContext(`${guard}()`, context, { timeout: 1000 }).type === 'Outlet';
};
const roles = [
  { id: 'admin', user: admin, view: 'admin', evidence: 'Target predicates role=admin; admin view is available only to this role and is the full management menu.' },
  { id: 'admin_user_view', user: admin, view: 'user', evidence: 'Same platform admin, with persisted cc.viewAs=user; user-facing menu only, same underlying administrator route permissions.' },
  { id: 'vendor_admin', user: vendorAdmin, view: 'user', evidence: 'role=vendor and vendor_role=admin; vendor menu adds child-vendor management.' },
  { id: 'vendor_standard', user: vendorStandard, view: 'user', evidence: 'role=vendor and vendor_role=standard; vendor menu without child-vendor management.' },
  { id: 'account_viewer', user: accountViewer, view: 'user', evidence: 'role=account_viewer or account_pool_view permission; user menu plus account observation item.' },
  { id: 'user', user, view: 'user', evidence: 'Ordinary authenticated role=user; user menu only.' },
].map(role => {
  const menuItems = menu(role.user, role.view);
  const accessibleRoutes = routes.filter(route => [...route.parentGuards, route.gate].filter(Boolean).every(gate => guardPass(gate, role.user)) && route.path !== '*').map(route => route.path);
  return { ...role, menu: menuItems, reachableRouteCount: accessibleRoutes.length, reachableRoutes: accessibleRoutes };
});
await writeFile(path.join(reportDir, 'roles.json'), JSON.stringify({ schema: 'target-client-role-navigation-and-guards/v1', evidence: 'Role predicates, route guards and navigation are statically defined in the target bundle and executed in a VM with mock principals; no target identity was used.', roles }, null, 2) + '\n');

console.log(JSON.stringify({ targetSha256: targetHash, sourceSha256: sha(source), parts: names.length, apiCallExpressions: rawSites.length, expandedCallVariants: calls.length, apiTuples: grouped.size, routes: routes.length, roles: roles.map(role => ({ id: role.id, menu: role.menu.length, reachable: role.reachableRouteCount })) }, null, 2));
