import assert from "node:assert/strict";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements } from "../support/console-form.mjs";
import { partFileWith } from "../support/parts.mjs";

// Locate the target component by its shipped behavior, not a build-local part id.
const source = await partFileWith('r === "username" ? "username" : "email"');
const componentName = source.text.match(/^function ([\w$]+)\(\)/)?.[1];
assert.ok(componentName, "target authentication component must have a stable declaration");
const text = (node) => node == null || node === false ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);

async function homepage(search = "", methods = ["magic_code"]) {
  const hooks = createHooks();
  const requests = [];
  const navigations = [];
  const fetchAuthMethods = async () => methods;
  const auth = {
    authMethods: methods,
    fetchAuthMethods,
    sendCode: async (email) => { requests.push({ action: "send-code", email }); },
  };
  const jsx = (type, props) => ({ type, props });
  const bundle = await createBundle({ local: true, globals: {
    // Freeze elapsed time: the resend countdown and delayed code input must not
    // run synchronously during this initial-page interaction check.
    setTimeout: () => 0,
    clearTimeout() {},
  }, overrides: {
    p: reactModule(hooks.hooks),
    n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    yk: () => (key) => key,
    Ud: () => [new URLSearchParams(search)],
    ai: () => (pathname) => navigations.push(pathname),
    Or: (select) => select(auth),
    g4: async () => "",
  } });
  const component = bundle.resolve(componentName);
  const render = () => hooks.render(component);
  render();
  await new Promise((resolve) => setImmediate(resolve));
  render();
  return { render, hooks, requests, navigations };
}

for (const search of ["", "mode=password-login", "mode=password-register"]) {
  const page = await homepage(search);
  try {
    const nodes = elements(page.render());
    const inputs = nodes.filter((node) => node.type === "input");
    assert.equal(inputs.length, 1, `${search || "default"}: only the target's email input is displayed`);
    assert.equal(inputs[0].props.type, "email");
    assert.equal(nodes.some((node) => node.props?.style?.gridTemplateColumns), false, "one enabled mode must not create a mode-tab bar");
    assert.equal(nodes.some((node) => node.type === "input" && node.props.type === "password"), false);
    assert.equal(nodes.some((node) => node.type === "h2" && text(node) === "auth.signIn"), true);
    const continueButton = nodes.find((node) => node.type === "button" && text(node) === "auth.continueWithEmail");
    assert.ok(continueButton, "target email flow keeps the Continue button");
    assert.equal(continueButton.props.disabled, true, "empty email cannot be submitted");

    inputs[0].props.onChange({ target: { value: "  parity@example.test  " } });
    const readyButton = elements(page.render()).find((node) => node.type === "button" && text(node) === "auth.continueWithEmail");
    assert.equal(readyButton.props.disabled, false);
    await readyButton.props.onClick();
    assert.deepEqual(page.requests, [{ action: "send-code", email: "parity@example.test" }]);
    assert.equal(elements(page.render()).some((node) => node.type === "h2" && text(node) === "auth.checkInbox"), true);

    const adminButton = elements(page.render()).find((node) => node.type === "button" && node.props.title === "auth.adminLogin");
    assert.ok(adminButton, "separate administrator login entry remains in the target layout");
    adminButton.props.onClick();
    assert.deepEqual(page.navigations, ["/admin-login"]);
  } finally {
    page.hooks.unmount();
  }
}

// Do not remove supported target behavior: administrators can explicitly enable
// additional modes, but the reconstruction must not invent them by default.
const configured = await homepage("", ["magic_code", "password_login"]);
try {
  const nodes = elements(configured.render());
  assert.equal(nodes.some((node) => node.props?.style?.gridTemplateColumns === "repeat(2, minmax(0, 1fr))"), true);
  const passwordTab = nodes.find((node) => node.type === "button" && text(node) === "auth.passwordLogin");
  assert.ok(passwordTab);
  passwordTab.props.onClick();
  assert.equal(elements(configured.render()).filter((node) => node.type === "input" && node.props.type === "password").length, 1);
} finally {
  configured.hooks.unmount();
}

console.log("auth homepage parity: PASS (email-only layout, rejected query modes, Continue flow, administrator entry and explicit extra mode)");
