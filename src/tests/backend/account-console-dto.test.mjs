import assert from "node:assert/strict";
import { accountConsoleView } from "../../backend/console-data.mjs";

// The account detail drawer renders stats.daily_req / daily_tok / daily_cost
// with toLocaleString()/toFixed(), so every one of them has to be a number even
// when the account has captured usage rows. A missing daily_tok blanked the
// whole console page with "Cannot read properties of undefined".
const now = new Date();
const iso = (ms) => new Date(now.getTime() - ms).toISOString();
const account = {
  id: "oa_dto",
  name: "dto-check",
  provider: "anthropic",
  status: "active",
  auth_kind: "oauth",
  max_sessions: 10,
  stats: {},
};
const rows = [
  { id: "u1", account_id: "oa_dto", created_at: iso(60_000), status_code: 200, request_model: "claude-opus-5-5", input_tokens: 85, output_tokens: 4, cache_read_input_tokens: 24409, cache_creation_input_tokens: 0, total_tokens: 89, cost: 0.038189 },
  { id: "u2", account_id: "oa_dto", created_at: iso(120_000), status_code: 200, request_model: "claude-opus-5-5", input_tokens: 83, output_tokens: 7, cache_read_input_tokens: 0, cache_creation_input_tokens: 24409, total_tokens: 90, cost: 0.4577 },
];

const view = accountConsoleView(account, rows, []);
for (const field of ["daily_req", "daily_tok", "daily_cost", "tpm", "rpm", "concurrent", "active_sessions", "cooldown_remaining_seconds"]) {
  assert.equal(typeof view.stats[field], "number", `stats.${field} must be a number`);
}
assert.equal(view.stats.daily_tok, 179);
assert.equal(view.stats.daily_req, 2);
assert.equal(typeof view.stats.session_slots.used, "number");
assert.equal(typeof view.stats.session_slots.max, "number");

// Accounts without any captured usage still have to satisfy the same shape.
const empty = accountConsoleView({ ...account, id: "oa_empty", stats: null }, [], []);
for (const field of ["daily_req", "daily_tok", "daily_cost", "tpm", "rpm", "concurrent", "active_sessions"]) {
  assert.equal(typeof empty.stats[field], "number", `empty stats.${field} must be a number`);
}

console.log("account-console-dto: PASS (daily_req/daily_tok/daily_cost numeric with and without captured usage)");
