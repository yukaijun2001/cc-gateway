#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";

function outcome(result) {
  return result.status === "fulfilled"
    ? { status: "fulfilled", user: result.value.user }
    : { status: "rejected", code: result.reason?.code, statusCode: result.reason?.status };
}

function assertSingleWinner(results) {
  const normalized = results.map(outcome);
  assert.equal(normalized.filter((item) => item.status === "fulfilled").length, 1, JSON.stringify(normalized));
  const rejected = normalized.find((item) => item.status === "rejected");
  assert.equal(rejected?.code, "identity_exists", JSON.stringify(normalized));
  assert.equal(rejected?.statusCode, 409, JSON.stringify(normalized));
}

async function stateAt(dataFile) {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

const root = await mkdtemp(path.join(tmpdir(), "claude-identity-concurrency-"));
const dataFile = path.join(root, "state.json");
const env = {
  NODE_ENV: "test",
  OFFLINE_ADMIN_IDENTIFIER: "wt000",
  OFFLINE_ADMIN_PASSWORD: "00000000",
  OFFLINE_ADMIN_EMAIL: "admin@example.test",
  OFFLINE_ADMIN_ROLE: "admin",
};

// Two service instances intentionally share one file. The store lock serializes
// their transactions, so uniqueness must be checked inside the same transaction
// that inserts the user rather than in an earlier read.
const first = await createBackend({ dataFile, env });
const second = await createBackend({ dataFile, env });

const emailRace = await Promise.allSettled([
  first.register({ email: "race@example.test", username: "email-race-a", password: "register-secret" }),
  second.register({ email: "RACE@example.test", username: "email-race-b", password: "register-secret" }),
]);
assertSingleWinner(emailRace);
let state = await stateAt(dataFile);
assert.equal(state.users.filter((user) => user.email?.toLowerCase() === "race@example.test").length, 1);

const usernameRace = await Promise.allSettled([
  first.register({ email: "username-a@example.test", username: "CaseUser", password: "register-secret" }),
  second.register({ email: "username-b@example.test", username: "caseuser", password: "register-secret" }),
]);
assertSingleWinner(usernameRace);
state = await stateAt(dataFile);
assert.equal(state.users.filter((user) => user.username?.toLowerCase() === "caseuser").length, 1);

const admin = (await first.login({ identifier: "wt000", password: "00000000", kind: "admin" })).user;
const vendorRace = await Promise.allSettled([
  first.createVendor(admin, { email: "vendor-a@example.test", username: "VendorRace", password: "vendor-secret" }),
  second.createVendor(admin, { email: "vendor-b@example.test", username: "vendorrace", password: "vendor-secret" }),
]);
assertSingleWinner(vendorRace);
state = await stateAt(dataFile);
assert.equal(state.users.filter((user) => user.username?.toLowerCase() === "vendorrace").length, 1);

console.log("identity concurrency: PASS (email, username, vendor; two service instances)");
