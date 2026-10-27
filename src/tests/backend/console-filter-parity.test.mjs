import assert from "node:assert/strict";
import { filterConsoleAccounts } from "../../backend/console-data.mjs";
import { handleNewBuildApi } from "../../backend/new-build-api.mjs";

// Filter semantics captured from the live target on 2026-10-25.  Three
// behaviours were easy to get wrong and are locked here:
//   * an unknown status / recovery window widens the result, never empties it;
//   * `query` searches name + email only (case-insensitive), never ids;
//   * archived-account validation rejects bad owner/date/page combinations.

const now = Date.parse("2026-10-25T12:00:00.000Z");
const rows = [
  { id: "a1", name: "Alpha", email: "alpha@example.test", status: "active", health_status: "healthy", group_ids: [], owner_user_id: "v1", stats: { cooldown: false, daily_cost: 5, rpm: 1, concurrent: 0, active_sessions: 0, session_slots: { used: 0, max: 10 }, fable5_available: false } },
  { id: "a2", name: "Beta", email: "beta@other.test", status: "disabled", health_status: "token_error", group_ids: [], owner_user_id: "v2", stats: { cooldown: false, daily_cost: 1, rpm: 0, concurrent: 0, active_sessions: 0, session_slots: { used: 0, max: 10 }, fable5_available: false } },
  { id: "a3", name: "Gamma", email: "gamma@example.test", status: "active", health_status: "revoked", group_ids: [], owner_user_id: "v2", stats: { cooldown: false, daily_cost: 9, rpm: 3, concurrent: 1, active_sessions: 1, session_slots: { used: 1, max: 10 }, fable5_available: false } },
];
const q = (query) => new URLSearchParams(query);
const ids = (params) => filterConsoleAccounts(rows, params, now).map((row) => row.id);

// --- unknown enum values are not filters ------------------------------------
// Default sort is created_at desc; the fixture has no timestamps, so rows stay
// in declaration order once the filter is removed.
const EVERY = ["a1", "a2", "a3"];
assert.deepEqual(ids(q("status=bogus")), EVERY);
assert.deepEqual(ids(q("status=failed")), EVERY);
assert.deepEqual(ids(q("recovery_window=bogus")), EVERY);
assert.deepEqual(ids(q("recovery_window=24h")), EVERY);

// Known values still narrow.
assert.deepEqual(ids(q("status=disabled")), ["a2"]);
assert.deepEqual(ids(q("status=token_error")), ["a2"]);
assert.deepEqual(ids(q("status=revoked")), ["a3"]);
assert.deepEqual(ids(q("status=cooldown")), []);

// --- query searches name + email only ---------------------------------------
assert.deepEqual(ids(q("query=alpha")), ["a1"]);
assert.deepEqual(ids(q("query=ALPHA")), ["a1"]);
assert.deepEqual(ids(q("query=example.test")), ["a1", "a3"]);
assert.deepEqual(ids(q("query=a1")), [], "ids must not be searched");
// The legacy `q` parameter is not part of the target contract.
assert.deepEqual(ids(q("q=alpha")), EVERY);

// --- archived-account validation -------------------------------------------
const collections = {
  users: [{ id: "root", username: "root" }],
  vendors: [
    { id: "root", username: "root", role: "vendor", vendor_role: "admin" },
    { id: "c1", username: "c1", role: "vendor", parent_vendor_id: "root" },
  ],
  oauthAccounts: [],
};
const store = {
  collection: async (name) => collections[name] ?? [],
  get: async (name, id) => (collections[name] ?? []).find((row) => row.id === id) ?? null,
  find: async (name) => collections[name] ?? [],
};
const json = (_r, status, value) => ({ status, value });
const error = (_r, status, code, message) => ({ status, value: { code, message } });
const user = { id: "root", role: "vendor", vendor_role: "admin" };
const call = (queryString) => handleNewBuildApi({ url: new URL(`http://local/api/admin/archived-accounts${queryString}`), req: { method: "GET" }, res: {}, store, u: user, json, error, readJson: async () => ({}) });

const cases = [
  ["?owner=__platform__", "不能查询平台归属"],
  ["?owner=bogus", "供应商筛选无效"],
  ["?created_from=bad", "添加日期无效，请使用 YYYY-MM-DD"],
  ["?created_to=2026-13-40x", "添加日期无效，请使用 YYYY-MM-DD"],
  ["?page=0", "分页参数无效"],
  ["?page=abc", "分页参数无效"],
  ["?page_size=7", "每页条数须为 20、50 或 100"],
];
for (const [queryString, message] of cases) {
  const result = await call(queryString);
  assert.equal(result.status, 400, `${queryString} must be rejected`);
  assert.equal(result.value.error, message, `${queryString} error text`);
}
// A roster owner is accepted; an empty owner means "no filter".
assert.equal((await call("?owner=c1")).status, 200);
assert.equal((await call("?owner=")).status, 200);
// The captured archive form always sends both date keys, including on initial
// load and reset. Empty values are unset filters, not malformed dates.
const emptyDates = await call("?page=1&page_size=20&query=&owner=&created_from=&created_to=");
assert.equal(emptyDates.status, 200);
assert.deepEqual(emptyDates.value, (await call("?page=1&page_size=20")).value);
assert.equal((await call("?created_from=2026-10-01&created_to=")).status, 200);
assert.equal((await call("?created_from=&created_to=2026-10-25")).status, 200);
assert.equal((await call("?page=999&page_size=20")).status, 200);

console.log("console filters: PASS (unknown enums widen, query=name/email, archived validation)");
