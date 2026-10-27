import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { DEFAULT_ACCOUNT_OPTIONS, DEFAULT_ACCOUNT_POLICY, normalizeAccountOptions } from "../../backend/account-policy-templates.mjs";
import { TARGET_DEFAULT_POLICY, TARGET_GROUP } from "../../backend/target-catalog.mjs";
import { SUPPLIED_CC_TEMPLATE_SHA256 } from "../../backend/cc-template-payload.mjs";
import { createHash } from "node:crypto";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { consoleForm, elements } from "../support/console-form.mjs";
import { claudeUpstream } from "../support/claude-upstream.mjs";

const plain = (value) => JSON.parse(JSON.stringify(value));
const original = await createBundle();
assert.deepEqual(plain(original.resolve("Qr")), DEFAULT_ACCOUNT_POLICY);
assert.deepEqual(plain(original.resolve("La")), DEFAULT_ACCOUNT_OPTIONS);
for (const value of [
  undefined, null, [], 3, {},
  { validate: { fastMode: false }, clean: { passthroughMaxTokens: false }, billing: { minCacheCreationTokens: 0 } },
  { clean: { blockedAnthropicBetaFlags: [" alpha ", "alpha", "has space", "", 3, "beta-1", "x".repeat(129)] } },
  { clean: { blockedAnthropicBetaFlags: Array.from({ length: 80 }, (_, i) => `flag-${i}`) }, canonicalCcMessages: false },
  { override: { userAgent: { value: "fixture" }, anthropicBeta: null, extraHeaders: { "x-test": "yes" } }, promptOverride: { tools: true }, promptEnv: { CWD: { mode: "override", value: "fixture" } } },
]) assert.deepEqual(normalizeAccountOptions(value), plain(original.resolve("zd")(value)));
console.log("PASS: production policy/options defaults and normalization match the original Qr/La/zd");

const root = await mkdtemp(path.join(tmpdir(), "policy-template-integration-"));
const dataFile = path.join(root, "state.json");
const upstream = await claudeUpstream();
const port = 40000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["server.mjs", "--host", "127.0.0.1", "--port", String(port)], {
  cwd: path.resolve(import.meta.dirname, "../.."),
  env: { ...process.env, ...upstream.env, NODE_ENV: "test", DATA_FILE: dataFile, ENABLE_DEVELOPMENT_ACCOUNTS: "true", HTTP_ACCESS_LOG: "false", OFFLINE_ADMIN_IDENTIFIER: "", OFFLINE_ADMIN_PASSWORD: "", OFFLINE_USER_IDENTIFIER: "", OFFLINE_USER_PASSWORD: "" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOutput = "";
child.stdout.on("data", (chunk) => { serverOutput += chunk; });
child.stderr.on("data", (chunk) => { serverOutput += chunk; });
let token;
const requests = [];
async function request(route, method = "GET", body) {
  const response = await fetch(`${base}/api${route}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(5000),
  });
  const value = await response.json();
  requests.push({ route, method, body, status: response.status });
  return { status: response.status, value };
}
async function api(route, options = {}) {
  const response = await request(route, options.method ?? "GET", options.body ? JSON.parse(options.body) : undefined);
  if (response.status >= 400) throw Object.assign(new Error(response.value.message ?? response.value.error), { status: response.status, code: response.value.error, detail: response.value });
  return response.value;
}
const tick = () => new Promise((resolve) => setImmediate(resolve));
const text = (node) => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (child.exitCode !== null) throw Error(serverOutput);
    try { if ((await fetch(`${base}/healthz`)).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  assert.ok(ready, serverOutput);
  const login = await request("/auth/admin-login", "POST", { identifier: "admin@local.test", password: "LocalAdmin@2026" });
  assert.equal(login.status, 200);
  token = login.value.accessToken;
  const adminToken = token;

  const suppliedBytes = await readFile(new URL("../../fixtures/cc-2.1.280-template-11tools.json", import.meta.url));
  assert.equal(createHash("sha256").update(suppliedBytes).digest("hex"), SUPPLIED_CC_TEMPLATE_SHA256);
  const supplied = JSON.parse(suppliedBytes);
  const expectedSystem = supplied.request.body.system.filter((block) => !/^\s*x-anthropic-billing-header:/i.test(block.text ?? ""));
  const ccList = await api("/admin/cc-disguise-templates");
  const ccDefault = ccList.items.find((item) => item.is_default);
  assert.deepEqual(ccDefault.tools, supplied.request.body.tools);
  assert.deepEqual(ccDefault.system_blocks, expectedSystem);
  assert.equal(ccDefault.tools_count, 11);
  assert.equal(ccDefault.system_blocks_count, 2);
  assert.deepEqual(ccDefault.bound_accounts, []);
  const ccHooks = createHooks();
  const ccPending = new Set();
  const ccJsx = (type, props) => ({ type, props });
  const ccBundle = await createBundle({ overrides: {
    p: reactModule(ccHooks.hooks), n: { jsx: ccJsx, jsxs: ccJsx, Fragment: "Fragment" },
    Q(route, options) {
      const action = api(route, options);
      ccPending.add(action);
      action.finally(() => ccPending.delete(action)).catch(() => {});
      return action;
    },
  } });
  const ccComponent = ccBundle.resolve("Ote");
  const renderCc = () => ccHooks.render(ccComponent);
  async function settleCc() {
    renderCc();
    for (let pass = 0; pass < 5; pass++) { await Promise.allSettled([...ccPending]); await tick(); renderCc(); }
    return renderCc();
  }
  function ccButton(tree, label) {
    const found = elements(tree).find((node) => node.props?.onClick && text(node) === label);
    assert.ok(found, `CC template button missing: ${label}`);
    assert.ok(!found.props.disabled);
    return found;
  }
  function ccInput(label) {
    const field = elements(renderCc()).find((node) => node.props?.label === label);
    const input = elements(field).find((node) => node.props?.onChange && "value" in node.props);
    assert.ok(input, `CC template field missing: ${label}`);
    return input;
  }
  async function ccRowClick(id, label) {
    const table = elements(renderCc()).find((node) => Array.isArray(node.props?.rows) && Array.isArray(node.props?.columns));
    const row = table.props.rows.find((item) => item.id === id);
    assert.ok(row);
    const actions = table.props.columns.find((column) => column.key === "actions").render(row);
    ccButton(actions, label).props.onClick();
    await settleCc();
  }
  await settleCc();
  await ccRowClick(ccDefault.id, "编辑");
  assert.deepEqual(JSON.parse(ccInput("Tools (JSON 数组)").props.value), supplied.request.body.tools);
  assert.deepEqual(JSON.parse(ccInput("System blocks (JSON 数组，可选)").props.value), expectedSystem);
  ccButton(renderCc(), "取消").props.onClick();
  await ccRowClick(ccDefault.id, "克隆");
  const clone = (await api("/admin/cc-disguise-templates")).items.find((item) => item.source === "cloned");
  assert.ok(clone?.id && clone.id !== ccDefault.id);
  assert.equal(clone.is_default, false);
  assert.deepEqual(clone.tools, ccDefault.tools);
  await ccRowClick(clone.id, "编辑");
  ccInput("描述").props.onChange({ target: { value: "Original CC editor regression" } });
  ccButton(renderCc(), "保存").props.onClick();
  await settleCc();
  assert.equal((await api(`/admin/cc-disguise-templates/${clone.id}`)).description, "Original CC editor regression");
  const bound = await api("/admin/oauth-accounts/import-token", { method: "POST", body: JSON.stringify({ access_token: "cc-bound-account-token", name: "Bound CC fixture", cc_template_id: clone.id }) });
  const defaultBound = await api("/admin/oauth-accounts/import-token", { method: "POST", body: JSON.stringify({ access_token: "cc-default-bound-account-token", name: "Deployment default CC fixture" }) });
  assert.equal(defaultBound.cc_template_id, ccDefault.id, "omitting cc_template_id must save the resolved deployment default, as the original fee hint specifies");
  assert.deepEqual((await api(`/admin/cc-disguise-templates/${clone.id}`)).bound_accounts, [{ id: bound.id, name: "Bound CC fixture" }]);
  assert.equal((await api("/admin/cc-disguise-templates")).items.find((item) => item.id === clone.id).used_by, 1);
  await ccRowClick(clone.id, "设为默认");
  assert.deepEqual((await api("/admin/cc-disguise-templates")).items.filter((item) => item.is_default).map((item) => item.id), [clone.id]);
  assert.equal((await api(`/admin/oauth-accounts/${defaultBound.id}`)).account.cc_template_id, ccDefault.id, "changing the deployment default must not rebind previously created accounts");
  const nextDefaultBound = await api("/admin/oauth-accounts/import-token", { method: "POST", body: JSON.stringify({ access_token: "cc-next-default-bound-account-token", name: "Next default CC fixture" }) });
  assert.equal(nextDefaultBound.cc_template_id, clone.id);
  const disguiseStatus = await api(`/admin/oauth-accounts/${nextDefaultBound.id}/disguise-status`);
  assert.equal(disguiseStatus.template_id, clone.id);
  assert.equal(disguiseStatus.tools_count, 11);
  await ccRowClick(clone.id, "删除");
  ccButton(renderCc(), "确认删除").props.onClick();
  await settleCc();
  assert.equal((await request(`/admin/cc-disguise-templates/${clone.id}`)).status, 404);
  assert.equal((await api(`/admin/oauth-accounts/${bound.id}`)).account.cc_template_id, null);
  assert.equal((await api(`/admin/oauth-accounts/${nextDefaultBound.id}`)).account.cc_template_id, null);
  assert.equal((await api(`/admin/oauth-accounts/${defaultBound.id}`)).account.cc_template_id, ccDefault.id);
  await api(`/admin/cc-disguise-templates/${ccDefault.id}/set-default`, { method: "POST" });
  await api(`/admin/oauth-accounts/${bound.id}`, { method: "DELETE" });
  await api(`/admin/oauth-accounts/${defaultBound.id}`, { method: "DELETE" });
  await api(`/admin/oauth-accounts/${nextDefaultBound.id}`, { method: "DELETE" });
  ccHooks.unmount();
  console.log("PASS: supplied 11-tool payload matches source bytes; original Ote editor/clone/default/delete and binding DTO work through HTTP");

  // Rendering ute() with actual HTTP results reproduces the former undefined
  // account_type crash instead of hiding it behind a friendly mock fixture.
  const hooks = createHooks();
  const pending = new Set();
  const jsx = (type, props) => ({ type, props });
  const bundle = await createBundle({ overrides: {
    p: reactModule(hooks.hooks), n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    Q(route, options) {
      const action = api(route, options);
      pending.add(action);
      action.finally(() => pending.delete(action)).catch(() => {});
      return action;
    },
    At: { confirm: async () => true },
  } });
  const component = bundle.resolve("ute");
  const render = () => hooks.render(component);
  async function settle() {
    render();
    for (let pass = 0; pass < 6; pass++) { await Promise.allSettled([...pending]); await tick(); render(); }
    return render();
  }
  async function click(label) {
    const found = elements(render()).find((node) => node.props?.onClick && text(node) === label);
    assert.ok(found, `Original policy-template button missing: ${label}`);
    assert.ok(!found.props.disabled, `${label} is disabled`);
    found.props.onClick();
    return settle();
  }
  function fill(label, value) {
    const field = elements(render()).find((node) => node.props?.label === label);
    const input = elements(field).find((node) => node.props?.onChange && "value" in node.props);
    assert.ok(input, `Original template field missing: ${label}`);
    input.props.onChange({ target: { value } });
    render();
  }
  await settle();
  assert.ok(text(render()).includes("default"));
  await click("编辑");
  const defaultEditor = elements(render()).find((node) => node.type === bundle.resolve("hx"));
  assert.deepEqual(plain(defaultEditor.props.value), DEFAULT_ACCOUNT_POLICY);
  await click("取消");

  await click("新增模板");
  fill("模板名称 *", "Original editor template");
  fill("说明", "HTTP persistence regression");
  const policyEditor = elements(render()).find((node) => node.type === bundle.resolve("hx"));
  policyEditor.props.onChange({ ...policyEditor.props.value, max_rpm: 27, max_tpm: 123456, max_concurrent: 3, max_sessions: 6, max_retries: 4 });
  render();
  const group = elements(render()).find((node) => node.props?.label === "wutong" && "checked" in node.props);
  assert.ok(group);
  group.props.onChange({ target: { checked: true } });
  render();
  const compatibility = elements(render()).find((node) => node.type === "button" && node.props?.["aria-expanded"] === false);
  assert.ok(compatibility);
  compatibility.props.onClick();
  const optionsEditor = elements(render()).find((node) => node.type === bundle.resolve("Pf"));
  optionsEditor.props.onChange({ ...optionsEditor.props.value, clean: { ...optionsEditor.props.value.clean, passthroughMaxTokens: false }, billing: { ...optionsEditor.props.value.billing, minCacheCreationTokens: 1234 } });
  await click("保存模板");
  const createRequest = requests.find((item) => item.method === "POST" && item.route === "/admin/account-policy-templates");
  assert.equal(createRequest.status, 201);
  assert.deepEqual(Object.keys(createRequest.body).sort(), ["name", "description", "group_ids", "policy", "account_options"].sort());
  let list = await api("/admin/account-policy-templates");
  let created = list.items.find((item) => item.name === "Original editor template");
  assert.equal(created.policy.max_rpm, 27);
  assert.equal(created.policy.max_retries, 4);
  assert.equal(created.account_options.clean.passthroughMaxTokens, false);
  assert.equal(created.account_options.billing.minCacheCreationTokens, 1234);
  assert.deepEqual(created.group_ids, [TARGET_GROUP.id]);
  assert.equal("rules" in created, false);
  await click("设为默认");
  list = await api("/admin/account-policy-templates");
  assert.deepEqual(list.items.filter((item) => item.is_default).map((item) => item.id), [created.id]);
  const detail = await api(`/admin/account-policy-templates/${created.id}`);
  assert.deepEqual(detail.policy, created.policy);
  assert.deepEqual(detail.account_options, created.account_options);
  const createdRow = elements(render()).find((node) => node.props?.className?.includes("first:border-t-0") && text(node).includes("Original editor template"));
  const editButton = elements(createdRow).find((node) => node.props?.onClick && text(node) === "编辑");
  assert.ok(editButton);
  editButton.props.onClick();
  fill("说明", "Updated through original editor");
  await click("保存模板");
  created = (await api("/admin/account-policy-templates")).items.find((item) => item.id === created.id);
  assert.equal(created.description, "Updated through original editor");
  assert.ok(requests.some((item) => item.method === "PATCH" && item.route === `/admin/account-policy-templates/${created.id}` && item.status === 200));
  console.log("PASS: original ute component → actual HTTP create/edit/default/detail; no account_type render crash");

  // Hidden vendors receive the same metadata-only template contract captured
  // on the target, but the server still applies the selected policy/options.
  token = (await request("/auth/admin-login", "POST", { identifier: "vendor-admin@local.test", password: "LocalVendorAdmin@2026" })).value.accessToken;
  const vendorToken = token;
  const hiddenList = await api("/admin/account-policy-templates");
  assert.equal(hiddenList.account_policy_visible, false);
  assert.ok(hiddenList.items.every((item) => !["policy", "rules", "account_options"].some((key) => key in item)));
  assert.equal((await request("/admin/account-policy-templates", "POST", { name: "denied" })).status, 403);
  const groups = (await api("/admin/groups")).items;
  const vendorFormProps = { groups, canSwitchBackend: false, groupSelectionRequired: true, vendorLimitedPolicy: true, accountPolicyVisible: false, accountPolicyEditable: false };
  const form = await consoleForm(api, { props: vendorFormProps });
  await form.settle();
  await form.click("下一步 →");
  form.select("import");
  form.fill("账号名", "Vendor selected template");
  form.fill("refresh_token", "policy-vendor-refresh-token");
  await form.click("下一步 →");
  await form.click("下一步 →");
  const vendorGroupCheckbox = elements(form.render()).find((node) => node.props?.onChange && "checked" in node.props);
  assert.ok(vendorGroupCheckbox);
  assert.equal(vendorGroupCheckbox.props.checked, true, "the selected policy carries its available group into step 4");
  assert.equal(elements(form.field("CC 伪装模板 *")).find((node) => node.props?.onChange && "value" in node.props).props.value, "");
  assert.equal(form.button("创建")?.props?.disabled, false);
  await form.click("创建");
  assert.ok(elements(form.render()).some((node) => node.props?.children === "完成"));
  const submit = form.requests.find((item) => item.route === "/admin/oauth-accounts/import-rt");
  const submitted = JSON.parse(submit.body);
  assert.equal(submitted.policy_template_id, created.id);
  assert.equal("max_rpm" in submitted, false);
  assert.equal("options" in submitted, false);
  assert.equal("cc_template_id" in submitted, false, "the original default selector intentionally omits cc_template_id");
  const vendorAccount = (await api("/admin/oauth-accounts")).accounts.find((item) => item.name === "Vendor selected template");
  assert.equal(vendorAccount.cc_template_id, ccDefault.id);
  assert.deepEqual(vendorAccount.group_ids, [TARGET_GROUP.id]);
  // The target hides policy scalars from vendors without policy access, so the
  // pool card renders Slots as a bare used-count rather than "used/max".
  for (const hidden of ["policy", "options", "max_rpm", "max_retries", "max_sessions", "max_concurrency", "weight"]) {
    assert.equal(hidden in vendorAccount, false, `hidden vendors must not receive ${hidden}`);
  }
  assert.deepEqual(Object.keys(vendorAccount.stats.session_slots).sort(), ["used"]);
  token = adminToken;
  const account = (await api("/admin/oauth-accounts")).accounts.find((item) => item.name === "Vendor selected template");
  assert.deepEqual(account.policy, created.policy);
  assert.deepEqual(account.options, created.account_options);
  assert.deepEqual(account.group_ids, [TARGET_GROUP.id]);
  assert.equal(account.max_concurrency, 3);
  assert.equal(account.account_type, "max");
  assert.equal(account.max_rpm, 27);
  assert.equal(account.max_retries, 4);
  assert.equal(account.max_sessions, 6);
  token = vendorToken;

  token = adminToken;
  const fixedCc = await api(`/admin/cc-disguise-templates/${ccDefault.id}/clone`, { method: "POST" });
  token = vendorToken;
  const fixedForm = await consoleForm(api, { props: vendorFormProps });
  await fixedForm.settle();
  await fixedForm.click("下一步 →");
  fixedForm.select("import");
  fixedForm.fill("账号名", "Vendor fixed CC template");
  fixedForm.fill("refresh_token", "policy-vendor-fixed-cc-refresh-token");
  await fixedForm.click("下一步 →");
  await fixedForm.click("下一步 →");
  const fixedGroupCheckbox = elements(fixedForm.render()).find((node) => node.props?.onChange && "checked" in node.props);
  assert.ok(fixedGroupCheckbox);
  assert.equal(fixedGroupCheckbox.props.checked, true);
  fixedForm.fill("CC 伪装模板 *", fixedCc.id);
  await fixedForm.click("创建");
  assert.ok(elements(fixedForm.render()).some((node) => node.props?.children === "完成"));
  const fixedSubmit = JSON.parse(fixedForm.requests.find((item) => item.route === "/admin/oauth-accounts/import-rt").body);
  assert.equal(fixedSubmit.cc_template_id, fixedCc.id);
  const fixedAccount = (await api("/admin/oauth-accounts")).accounts.find((item) => item.name === "Vendor fixed CC template");
  assert.equal(fixedAccount.cc_template_id, fixedCc.id);
  assert.deepEqual(fixedAccount.group_ids, [TARGET_GROUP.id]);
  form.hooks.unmount();
  fixedForm.hooks.unmount();

  // Explicit overrides and empty group selection must survive the shared seam.
  // /import-token is admin-only on the target (vendors get 403), so these
  // override assertions run with the platform admin session.
  token = adminToken;
  const override = await api("/admin/oauth-accounts/import-token", { method: "POST", body: JSON.stringify({ access_token: "policy-explicit-token", policy_template_id: created.id, group_ids: [], max_rpm: 9, max_concurrent: 2, options: { clean: { passthroughMaxTokens: true } } }) });
  assert.equal(override.policy.max_rpm, 9);
  assert.equal(override.policy.max_tpm, 123456);
  assert.equal(override.policy.max_retries, 4);
  assert.equal(override.max_concurrency, 2);
  assert.deepEqual(override.group_ids, []);
  assert.equal(override.options.clean.passthroughMaxTokens, true);
  const automatic = await api("/admin/oauth-accounts/import-token", { method: "POST", body: JSON.stringify({ access_token: "policy-automatic-token" }) });
  assert.equal(automatic.policy.max_rpm, 27);
  assert.deepEqual(automatic.group_ids, [TARGET_GROUP.id]);
  const missing = await request("/admin/oauth-accounts/import-token", "POST", { access_token: "policy-missing-token", policy_template_id: "unknown" });
  assert.equal(missing.status, 400);
  assert.equal(missing.value.error, "policy_template_not_found");
  console.log("PASS: original hidden-vendor fee form submits template_id and shared import persists policy/options/groups; default and explicit overrides");

  token = adminToken;
  const patched = await api(`/admin/account-policy-templates/${created.id}`, { method: "PATCH", body: JSON.stringify({ policy: { ...created.policy, max_rpm: 88 }, account_options: { ...created.account_options, events: { emitTengu: false } } }) });
  assert.equal(patched.policy.max_rpm, 88);
  token = adminToken;
  assert.equal((await api(`/admin/oauth-accounts/${account.id}`)).policy.max_rpm, 27, "editing the template must not mutate existing accounts");
  const state = JSON.parse(await readFile(dataFile, "utf8"));
  const capture = state.policyTemplates.find((item) => item.id === TARGET_DEFAULT_POLICY.id);
  assert.deepEqual(capture, { ...TARGET_DEFAULT_POLICY, is_default: false }, "projection must not overwrite captured metadata with inferred policy values; only the explicit set-default action changes its flag");
  assert.ok(state.oauthAccounts.find((item) => item.id === account.id).access_token_enc);
  assert.equal(state.oauthAccounts.find((item) => item.id === account.id).cc_template_id, ccDefault.id);
  assert.equal(state.oauthAccounts.find((item) => item.id === fixedAccount.id).cc_template_id, fixedCc.id);
  assert.equal(JSON.stringify(state).includes("policy-explicit-token"), false);
  assert.equal(JSON.stringify(state).includes("policy-missing-token"), false);
  await api(`/admin/account-policy-templates/${created.id}`, { method: "DELETE" });
  assert.equal((await request(`/admin/account-policy-templates/${created.id}`)).status, 404);
  assert.equal((await api(`/admin/oauth-accounts/${account.id}`)).policy.max_rpm, 27, "deletion must preserve already-created account policy");
  const missingCc = await request("/admin/oauth-accounts/import-token", "POST", { access_token: "cc-missing-template-token", cc_template_id: "unknown" });
  assert.equal(missingCc.status, 400);
  assert.equal(missingCc.value.error, "cc_template_not_found");
  hooks.unmount();
  console.log("PASS: original native fee default/fixed CC selections persist concrete template IDs and groups; default changes do not rebind accounts");
  console.log("PASS: template edits/deletion preserve existing account policy, ciphertext persistence and untouched target metadata");
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  await upstream.close();
  await rm(root, { recursive: true, force: true });
}
