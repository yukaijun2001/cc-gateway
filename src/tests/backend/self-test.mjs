#!/usr/bin/env node
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";

const root = await mkdtemp(path.join(tmpdir(), "claude-rebuild-backend-"));
const dataFile = path.join(root, "state.json");
const env = {
  NODE_ENV: "test",
  OFFLINE_ADMIN_IDENTIFIER: "wt000",
  OFFLINE_ADMIN_PASSWORD: "00000000",
  OFFLINE_ADMIN_EMAIL: "ykj@qhys.cloud",
  OFFLINE_ADMIN_ROLE: "vendor",
  OFFLINE_VENDOR_ROLE: "standard",
};

const backend = await createBackend({ dataFile, env });
const loggedIn = await backend.login({ identifier: "wt000", password: "00000000", kind: "admin" });
assert.equal(loggedIn.user.role, "vendor");
assert.equal(loggedIn.user.vendor_role, "standard");
assert.ok(loggedIn.accessToken);
const user = await backend.resolveSession(loggedIn.accessToken, { touch: true });
assert.equal(user.username, "wt000");

const client = await backend.createClient(user, { name: "self-test" });
assert.match(client.token, /^sk-/);
assert.equal((await backend.listClients(user)).length, 1);
assert.equal((await backend.updateClient(user, client.id, { quota_usd: 3 })).quota_usd, 3);
assert.match((await backend.rotateClient(user, client.id)).token, /^sk-/);
assert.equal((await backend.listClients(user))[0].token_hash, undefined);

const group = (await backend.listGroups(user))[0];
assert.equal(group.is_default, true);
assert.equal(await backend.listVendors(user).catch((error) => error.code), "forbidden");

await backend.appendRequest({ client_id: client.id, request_model: "opus", spend_usd: 0.25, input_tokens: 10, output_tokens: 4 }, user);
assert.equal((await backend.listLogs(user)).items.length, 1);
assert.equal((await backend.usage(user, { granularity: "day" })).buckets.length, 1);

const persisted = JSON.parse(await readFile(dataFile, "utf8"));
assert.equal(persisted.clients.length, 1);
assert.equal(persisted.sessions[0].token_hash.length, 64);
assert.equal(persisted.users[0].password_hash.startsWith("scrypt$"), true);
assert.notEqual(persisted.users[0].password_hash, "00000000");
assert.equal(JSON.stringify(persisted.sessions).includes("wt000"), false);

// Regression: a local state file may contain the old legacy hash for the
// configured bootstrap user.  Re-initialization must synchronize it to the
// current offline fixture so wt000/00000000 remains usable after restart.
const seededAdmin = (await backend.store.find("users", (item) => item.username === "wt000"))[0];
await backend.store.update("users", seededAdmin.id, (item) => ({
  ...item,
  password_hash: createHash("sha256").update("stale-password").digest("hex"),
}));
const restarted = await createBackend({ dataFile, env });
assert.equal((await restarted.listClients(user)).length, 1);
assert.equal((await restarted.login({ identifier: "wt000", password: "00000000", kind: "admin" })).user.username, "wt000");

const registered = await restarted.register({ email: "person@example.test", username: "person", password: "register-secret" });
assert.match(registered.accessToken, /^sess_/);
assert.equal(registered.user.email, "person@example.test");
assert.equal((await restarted.login({ identifier: "person", password: "register-secret" })).user.username, "person");
assert.equal(await restarted.register({ email: "short@example.test", username: "short", password: "short" }).catch((error) => error.code), "invalid_password");
assert.equal(await restarted.register({ email: "long@example.test", username: "long", password: "x".repeat(129) }).catch((error) => error.code), "invalid_password");
const existingMagic = await restarted.issueEmailVerification("person@example.test", { exposeCode: true });
const existingMagicLogin = await restarted.verifyCode("PERSON@example.test", existingMagic.code);
assert.match(existingMagicLogin.accessToken, /^sess_/);
assert.equal(existingMagicLogin.user.email, "person@example.test");
assert.equal(existingMagicLogin.needsUsername, undefined);
assert.equal(await restarted.resolveSession(existingMagicLogin.accessToken).then((item) => item.username), "person");
assert.equal(await restarted.register({ email: "PERSON@example.test", username: "another", password: "register-secret" }).catch((error) => error.code), "identity_exists");
assert.equal(await restarted.register({ email: "forged@example.test", username: "forged", verifiedToken: "attacker-controlled" }).catch((error) => error.code), "invalid_verification_token");
const lockedChallenge = await restarted.issueEmailVerification("locked@example.test", { exposeCode: true });
const wrongCode = lockedChallenge.code === "111111" ? "222222" : "111111";
for (let attempt = 0; attempt < 5; attempt += 1) assert.equal(await restarted.verifyEmailCode("locked@example.test", wrongCode).catch((error) => error.code), "invalid_code");
assert.equal(await restarted.verifyEmailCode("locked@example.test", lockedChallenge.code).catch((error) => error.code), "invalid_code");
const challenge = await restarted.issueEmailVerification("magic@example.test", { exposeCode: true });
assert.match(challenge.code, /^\d{6}$/);
const verified = await restarted.verifyEmailCode("magic@example.test", challenge.code);
assert.match(verified.verifiedToken, /^verify_/);
assert.equal(await restarted.verifyEmailCode("magic@example.test", challenge.code).catch((error) => error.code), "invalid_code");
assert.equal(await restarted.register({ email: "other@example.test", username: "wrong-email", verifiedToken: verified.verifiedToken }).catch((error) => error.code), "invalid_verification_token");
const magicRegistered = await restarted.register({ email: "MAGIC@example.test", username: "magic-user", verifiedToken: verified.verifiedToken });
assert.equal(magicRegistered.user.email_verified, true);
assert.equal(await restarted.register({ email: "magic-again@example.test", username: "magic-again", verifiedToken: verified.verifiedToken }).catch((error) => error.code), "invalid_verification_token");
const malformedChallenge = await restarted.issueEmailVerification("malformed@example.test", { exposeCode: true });
await restarted.store.update("verificationChallenges", (await restarted.store.find("verificationChallenges", (item) => item.email === "malformed@example.test"))[0].id, (item) => ({ ...item, expires_at: "not-a-date" }));
assert.equal(await restarted.verifyEmailCode("malformed@example.test", malformedChallenge.code).catch((error) => error.code), "invalid_code");
const malformedTokenChallenge = await restarted.issueEmailVerification("malformed-token@example.test", { exposeCode: true });
const malformedToken = await restarted.verifyEmailCode("malformed-token@example.test", malformedTokenChallenge.code);
await restarted.store.update("verificationChallenges", (await restarted.store.find("verificationChallenges", (item) => item.email === "malformed-token@example.test"))[0].id, (item) => ({ ...item, token_expires_at: "not-a-date", token_consumed_at: null }));
assert.equal(await restarted.register({ email: "malformed-token@example.test", username: "malformed-token", verifiedToken: malformedToken.verifiedToken }).catch((error) => error.code), "invalid_verification_token");
const renamed = await restarted.updateMe(registered.user, { username: "renamed", role: "admin", password_hash: "unsafe" });
assert.equal(renamed.username, "renamed");
assert.equal(renamed.role, "user");
assert.equal(renamed.password_hash, undefined);

// Reconcile the persisted local bootstrap identity with the captured supplier
// administrator profile instead of keeping stale platform-admin display data.
const profileFile = path.join(root, "supplier-admin-state.json");
const profileEnv = {
  NODE_ENV: "test",
  OFFLINE_ADMIN_IDENTIFIER: "supplier-admin@example.test",
  OFFLINE_ADMIN_PASSWORD: "profile-password",
  OFFLINE_ADMIN_EMAIL: "supplier-admin@example.test",
  OFFLINE_ADMIN_ROLE: "admin",
};
await createBackend({ dataFile: profileFile, env: profileEnv });
const supplierProfile = {
  ...profileEnv,
  OFFLINE_ADMIN_USERNAME: "supplier_admin",
  OFFLINE_ADMIN_ROLE: "vendor",
  OFFLINE_VENDOR_ROLE: "admin",
};
const supplierBackend = await createBackend({ dataFile: profileFile, env: supplierProfile });
const supplierUser = (await supplierBackend.store.find("users", (item) => item.email === "supplier-admin@example.test"))[0];
assert.equal(supplierUser.username, "supplier_admin");
assert.equal(supplierUser.role, "vendor");
assert.equal(supplierUser.vendor_role, "admin");
assert.equal((await supplierBackend.login({ identifier: "supplier-admin@example.test", password: "profile-password", kind: "admin" })).user.username, "supplier_admin");
console.log("backend self-test: PASS");
