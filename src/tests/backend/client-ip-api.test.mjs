import assert from "node:assert/strict";
import { handleNewBuildApi } from "../../backend/new-build-api.mjs";

const client = {
  id: "cli_test",
  owner_user_id: "usr_test",
  allowed_ips: ["203.0.113.0/24"],
  ip_allowlist_mode: "monitor",
};
const logs = [
  { client_id: client.id, client_ip: "203.0.113.10", created_at: new Date().toISOString(), blocked: false },
  { client_id: client.id, client_ip: "198.51.100.10", created_at: new Date().toISOString(), blocked: true, block_reason: "ip_not_allowed" },
];
const store = {
  async get(name, id) { return name === "clients" && id === client.id ? structuredClone(client) : null; },
  async find(name, predicate) {
    const rows = name === "logs" ? logs : [];
    return structuredClone(rows.filter(predicate));
  },
};
const req = { method: "GET" };
let response;
const res = {};
const json = (_res, status, body) => { response = { status, body }; return true; };
const error = (_res, status, code, message) => { response = { status, body: { error: code, message } }; return true; };
const handled = await handleNewBuildApi({
  req,
  res,
  url: new URL(`http://local/api/clients/${client.id}/ips?days=30`),
  store,
  u: { id: "usr_test", role: "user" },
  json,
  error,
  readJson: async () => ({}),
});
assert.equal(handled, true);
assert.equal(response.status, 200);
assert.equal(response.body.client_id, client.id);
assert.equal(response.body.days, 30);
assert.equal(response.body.total, 2);
assert.equal(response.body.recorded, true);
assert.equal(response.body.ips.find((row) => row.ip === "203.0.113.10").in_allowlist, true);
assert.equal(response.body.ips.find((row) => row.ip === "198.51.100.10").blocked_count, 1);

console.log("client-ip-api: PASS (owner scope, fields, allowlist flag, blocked count)");
