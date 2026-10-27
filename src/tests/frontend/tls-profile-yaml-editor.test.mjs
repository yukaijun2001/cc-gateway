import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements } from "../support/console-form.mjs";
import { SUPPLIED_CLAUDE_CODE_TLS_PROFILE } from "../../backend/tls-profiles.mjs";
import { parseTlsProfileYaml, tlsProfileYamlFor, mergeTlsProfileYaml } from "../../public/assets/tls-profile-yaml.js";

const fixture = await readFile(new URL("../../fixtures/claude-code-2.1.280-tls-fingerprint.yaml", import.meta.url), "utf8");
const profile = { ...structuredClone(SUPPLIED_CLAUDE_CODE_TLS_PROFILE), config_yaml: fixture, ref_count: 1 };
const hooks = createHooks();
const requests = [];
const alerts = [];
const jsx = (type, props) => ({ type, props });
const bundle = await createBundle({ local: true, overrides: {
  parseTlsProfileYaml, tlsProfileYamlFor, mergeTlsProfileYaml,
  p: reactModule(hooks.hooks),
  n: { jsx, jsxs: jsx, Fragment: "Fragment" },
  At: { alert: async (message) => alerts.push(message) },
  Q: async (route, options = {}) => {
    if (options.method === "PATCH") {
      const body = JSON.parse(options.body);
      requests.push({ route, body });
      Object.assign(profile, body);
      return structuredClone(profile);
    }
    return { profiles: [structuredClone(profile)] };
  },
} });
const component = bundle.resolve("Mte");
const render = () => hooks.render(component);
const text = (node) => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);
const button = (label) => {
  const found = elements(render()).find((node) => node.type === "button" && text(node) === label);
  assert.ok(found, `button missing: ${label}`);
  return found;
};
const yamlInput = () => elements(render()).find((node) => node.type === "textarea" && node.props.placeholder?.startsWith("# 在此粘贴指纹配置文本"));

render();
await new Promise((resolve) => setImmediate(resolve));
await button("编辑").props.onClick();
assert.equal(yamlInput().props.value, fixture, "Edit must display the saved YAML, not an empty import box");
assert.ok(!elements(render()).some((node) => node.type === "button" && text(node) === "解析并填充"));
assert.ok(!elements(render()).some((node) => node.type === "button" && text(node) === "编辑"), "The profile already open in the editor must not show a redundant edit button");
assert.ok(button("删除"), "The row keeps its delete action while editing");

const edited = fixture.replace('runtime: Bun 1.4.3', 'runtime: Bun 1.4.4').replace('    - "http/1.1"', '    - "h2"');
yamlInput().props.onChange({ target: { value: edited } });
await button("保存").props.onClick();
assert.equal(alerts.length, 0);
assert.equal(requests.length, 1);
assert.equal(requests[0].body.config_yaml, edited, "Save must persist the edited YAML text");
assert.deepEqual(requests[0].body.alpn_protocols, ["h2"], "Save must parse YAML even without clicking parse first");
await button("编辑").props.onClick();
assert.equal(yamlInput().props.value, edited, "Reopening must display the last saved YAML");

yamlInput().props.onChange({ target: { value: "cipher_suites: [broken" } });
await button("保存").props.onClick();
assert.equal(requests.length, 1, "Invalid YAML must not submit or close the editor");
assert.equal(alerts.length, 1);
assert.equal(yamlInput().props.value, "cipher_suites: [broken");

// The unchanged YAML draft must not revert structured-form changes at save.
await button("取消").props.onClick();
assert.ok(button("编辑"), "Cancel restores the edit entry point");
await button("编辑").props.onClick();
const nameInput = elements(render()).find((node) => node.type === "input" && node.props.placeholder === "profile 名称");
nameInput.props.onChange({ target: { value: "Updated display name" } });
await button("保存").props.onClick();
assert.equal(requests.at(-1).body.name, "Updated display name");
assert.equal(requests.at(-1).body.config_yaml, edited);
assert.deepEqual(requests.at(-1).body.alpn_protocols, ["h2"]);
hooks.unmount();
console.log("TLS YAML editor: PASS (read-back, direct YAML save, reopen, active-row actions and invalid input)");
