import assert from "node:assert/strict";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements, button } from "../support/console-form.mjs";

const hooks = createHooks(), requests = [], toasts = [];
let saved = { host: "smtp.example.test", port: "587", secure: false, require_tls: true, username: "mailer", password: "", password_configured: true, credentials_readable: true, from: "gateway@example.test", configured: true };
let failTest = false;
const jsx = (type, props) => ({ type, props });
const bundle = await createBundle({ local: true, overrides: {
  p: reactModule(hooks.hooks), n: { jsx, jsxs: jsx, Fragment: "Fragment" },
  Q: async (route, init = {}) => {
    const payload = init.body ? JSON.parse(init.body) : null;
    requests.push({ route, method: init.method || "GET", payload });
    if (route === "/admin/settings/smtp/test") {
      if (failTest) throw Error("smtp_auth_failed");
      return { ok: true, status: "accepted_by_smtp" };
    }
    assert.equal(route, "/admin/settings/smtp", "SMTP form must use its dedicated encrypted API");
    if (init.method === "PUT") saved = { ...saved, ...payload, password: "", password_configured: payload.clear_password ? false : true };
    return structuredClone(saved);
  },
} });
const Component = bundle.resolve("$h"), fields = bundle.resolve("Tne");
const render = () => hooks.render(() => Component({ fields, onToast: toast => toasts.push(toast) }), { maxPasses: 40 });
const settle = async () => { for (let i = 0; i < 5; i++) { await new Promise(resolve => setImmediate(resolve)); render(); } return render(); };
const field = label => elements(render()).find(node => node.props?.label === label);
const fill = (label, value) => { const input = elements(field(label)).find(node => node.props?.onChange && "value" in node.props); assert.ok(input, label); input.props.onChange({ target: { value } }); render(); };
try {
  await settle();
  assert.equal(elements(field("密码")).find(node => "value" in (node.props || {})).props.value, "");
  fill("SMTP 主机", "smtp.changed.test");
  fill("密码", "test-only-password");
  assert.equal(button(render(), "测试邮件").props.disabled, true, "unsaved settings must not trigger a misleading test of old settings");
  await button(render(), "保存").props.onClick();
  await settle();
  const write = requests.find(request => request.method === "PUT");
  assert.equal(write.payload.host, "smtp.changed.test");
  assert.equal(write.payload.password, "test-only-password");
  assert.equal(write.payload.require_tls, true);
  assert.equal(elements(field("密码")).find(node => "value" in (node.props || {})).props.value, "", "saved password must be removed from form state");
  assert.ok(requests.filter(request => request.method === "GET").length >= 2, "save must reread persisted configuration");
  fill("测试收件地址", "ops@example.test");
  button(render(), "测试邮件").props.onClick();
  await settle();
  assert.equal(requests.at(-1).payload.recipient, "ops@example.test");
  assert.match(toasts.at(-1).message, /SMTP.*不代表/);
  failTest = true;
  button(render(), "测试邮件").props.onClick();
  await settle();
  assert.equal(toasts.at(-1).tone, "err");
  assert.equal(toasts.at(-1).message, "smtp_auth_failed");
  const clear = field("清除密码（须同时清空用户名）");
  clear.props.onChange({ target: { checked: true } }); render();
  fill("用户名", "");
  await button(render(), "保存").props.onClick(); await settle();
  assert.equal(requests.filter(request => request.method === "PUT").at(-1).payload.clear_password, true);
  assert.equal(saved.password_configured, false);
  console.log("SMTP form: PASS (dedicated API, save/reread, password masking/clear, real-test action contract and failure feedback)");
} finally { hooks.unmount(); }
