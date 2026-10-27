import test from "node:test";
import assert from "node:assert/strict";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements, button } from "../support/console-form.mjs";

test("Kafka page uses real encryption readiness and refuses HTTP-200 failed publish as success", async t => {
  const hooks = createHooks(), requests = [];
  t.after(() => hooks.unmount());
  let ready = true, published = { ok: false, queued: false, code: "kafka_record_not_acknowledged" };
  const jsx = (type, props) => ({ type, props });
  const bundle = await createBundle({ local: true, overrides: {
    p: reactModule(hooks.hooks), n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    Q: async (route, options = {}) => {
      requests.push({ route, method: options.method || "GET" });
      if (route.endsWith("/test")) return published;
      if (route.endsWith("/status")) return { enabled: true, active_generation: 0, desired_generation: 0, status: "configured" };
      return { enabled: true, encryption_ready: ready, brokers: ["redpanda:9092"], topic: "events", generation: 0, sasl: { enabled: false } };
    },
  } });
  const render = () => hooks.render(bundle.resolve("Pre"), { maxPasses: 40 });
  const settle = async () => { for (let i = 0; i < 5; i++) { await new Promise(resolve => setImmediate(resolve)); render(); } return render(); };
  const text = node => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);
  const toast = () => elements(render()).find(node => node.props?.toast)?.props.toast;
  await settle();
  assert.ok(elements(render()).some(node => node.props?.children === "凭证加密已就绪"), "Kafka card aside must render actual readiness badge");
  button(render(), "测试已保存配置").props.onClick(); await settle();
  assert.equal(toast().tone, "err"); assert.equal(toast().message, "kafka_record_not_acknowledged");
  published = { ok: true, queued: true, response: { offsets: [{ partition: 0, offset: 1 }] } };
  button(render(), "测试已保存配置").props.onClick(); await settle();
  assert.equal(toast().tone, "ok"); assert.match(toast().message, /确认接收/);
  assert.equal(requests.filter(row => row.route.endsWith("/test")).length, 2);
});
