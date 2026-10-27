import assert from "node:assert/strict";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";

const state = { settings: [], monitoring_alert_channels: [], monitoring_alert_deliveries: [], monitoring_alert_rules: [], logs: [] };
const store = {
  async read() { return structuredClone(state); },
  async collection(name) { return structuredClone(name === "settings" ? state.settings : state[name] || []); },
  async transact(mutator) { const result = mutator(state); return result; },
};

async function call(method, pathname, body = undefined) {
  const result = { status: null, body: null };
  const req = { method, body };
  const url = new URL(`http://localhost${pathname}`);
  const json = (_res, status, value) => { result.status = status; result.body = value; return value; };
  const error = (_res, status, code, message) => { result.status = status; result.body = { error: code, message }; return result.body; };
  await handleMonitoringApi({ req, res: {}, u: { id: "admin", role: "admin" }, url, store, json, error, readJson: async () => body, text: null });
  return result;
}

let result = await call("POST", "/admin/log-export/kafka/test", { generation: 0 });
assert.equal(result.status, 200);
assert.equal(result.body.ok, false);
assert.equal(result.body.status, "not_configured");

result = await call("POST", "/admin/license/online", { authorization_code: "fake" });
assert.equal(result.status, 200);
assert.equal(result.body.code, "online_license_credentials_required");

result = await call("POST", "/admin/license/offline", {});
assert.equal(result.status, 200);
assert.equal(result.body.code, "license_required");

result = await call("POST", "/admin/kibana/session", {});
assert.equal(result.status, 200);
assert.equal(result.body.ok, false);
assert.equal(result.body.status, "not_configured");

result = await call("POST", "/admin/alerts/channels/test-channel", { name: "test" });
// Unknown channel must never be reported as delivered/queued.
assert.equal(result.status, 404);

console.log("integration status: PASS");
