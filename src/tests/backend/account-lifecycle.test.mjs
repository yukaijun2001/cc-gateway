import assert from "node:assert/strict";
import { accountLifecycleView } from "../../backend/account-lifecycle.mjs";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";

const now = Date.parse("2026-10-24T12:00:00.000Z");
const from = "2026-10-17T12:00:00.000Z";
const to = "2026-10-24T12:00:00.000Z";
const groups = [
  { id: "group-a", name: "Alpha" },
  { id: "group-b", name: "Beta" },
];
const accounts = [
  {
    id: "a1",
    group_ids: ["group-a"],
    status: "archived",
    created_at: "2026-10-20T00:00:00.000Z",
    deleted_at: "2026-10-22T00:00:00.000Z",
  },
  {
    id: "a2",
    group_ids: ["group-b"],
    status: "banned",
    created_at: "2026-10-19T00:00:00.000Z",
    updated_at: "2026-10-23T00:00:00.000Z",
  },
  {
    id: "a3",
    group_ids: ["group-a"],
    status: "active",
    health_status: "token_error",
    created_at: "2026-10-18T00:00:00.000Z",
    updated_at: "2026-10-23T00:00:00.000Z",
  },
  {
    id: "a4",
    group_ids: ["group-a"],
    status: "active",
    created_at: "2026-10-01T00:00:00.000Z",
  },
];
const logs = [
  { id: "l1", account_id: "a1", status_code: 429, created_at: "2026-10-21T00:00:00.000Z" },
  { id: "l2", account_id: "a1", status_code: 200, created_at: "2026-10-21T00:10:00.000Z" },
  { id: "l3", account_id: "a2", status_code: 429, created_at: "2026-10-22T00:00:00.000Z" },
  { id: "l4", account_id: "a2", status_code: 429, created_at: "2026-10-22T00:01:00.000Z" },
];

const result = accountLifecycleView({ accounts, logs, groups, from, to, now });
assert.equal(result.overall.new_accounts, 3);
assert.equal(result.overall.banned_accounts, 1);
assert.equal(result.overall.token_error_accounts, 1);
assert.equal(result.overall.rate_limited_accounts, 2);
assert.equal(result.overall.recovered_accounts, 1);
assert.equal(result.overall.recovery_rate, 0.5);
assert.equal(result.overall.recovery_sample_count, 1);
assert.equal(result.overall.avg_recovery_ms, 10 * 60 * 1000);
assert.equal(result.overall.first_rate_limit_sample_count, 2);
assert.equal(result.overall.avg_first_rate_limit_ms, 2 * 24 * 60 * 60 * 1000);
assert.equal(result.overall.survival_sample_count, 1);
assert.equal(result.overall.avg_survival_ms, 2 * 24 * 60 * 60 * 1000);
assert.equal(result.groups.find((group) => group.group_id === "group-a").new_accounts, 2);
assert.equal(result.groups.find((group) => group.group_id === "group-a").rate_limited_accounts, 1);
assert.equal(result.groups.find((group) => group.group_id === "group-b").banned_accounts, 1);
assert.equal(result.partial, false);
assert.equal(result.recovery_partial, true);

assert.throws(() => accountLifecycleView({
  accounts: [],
  logs: [],
  groups: [],
  from: to,
  to: from,
}), (error) => error.code === "invalid_time_range" && error.status === 400);

const state = {
  settings: [],
  logs,
  groups,
  oauthAccounts: accounts,
  monitoring_alert_channels: [],
  monitoring_alert_deliveries: [],
  monitoring_alert_rules: [],
};
const store = {
  async read() { return structuredClone(state); },
  async collection(name) { return structuredClone(state[name] || []); },
  async transact(mutator) { return mutator(state); },
};
let response;
const req = { method: "GET", body: undefined };
const url = new URL(`http://localhost/admin/account-lifecycle?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
const json = (_res, status, value) => { response = { status, body: value }; return value; };
const error = (_res, status, code, message) => { response = { status, body: { error: code, message } }; return response.body; };
await handleMonitoringApi({
  req,
  res: {},
  u: { id: "admin", role: "admin" },
  url,
  store,
  json,
  error,
  readJson: async () => undefined,
  text: null,
});
assert.equal(response.status, 200);
assert.equal(response.body.overall.recovery_rate, 0.5);
assert.equal(response.body.groups.length, 2);

console.log("account lifecycle: PASS (real account/log aggregation, grouping, recovery and validation)");
