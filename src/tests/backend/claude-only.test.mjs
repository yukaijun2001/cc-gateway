import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";

const root = await mkdtemp(path.join(tmpdir(), "claude-only-"));
try {
const backend = await createBackend({
  dataFile: path.join(root, "state.json"),
  env: {
    OFFLINE_ADMIN_IDENTIFIER: "wt000",
    OFFLINE_ADMIN_PASSWORD: "00000000",
    OFFLINE_ADMIN_EMAIL: "admin@example.test",
    OFFLINE_ADMIN_ROLE: "admin",
  },
});
const session = await backend.login({ identifier: "wt000", password: "00000000", kind: "admin" });
const admin = session.user;

const canonical = await backend.createOAuthAccount(admin, { provider: "claude", label: "canonical" });
assert.equal(canonical.provider, "anthropic", "claude alias is canonicalized to anthropic");
assert.equal(canonical.inference_backend, "native", "Claude defaults to the target native transport");
const docker = await backend.createOAuthAccount(admin, { provider: "anthropic", label: "docker", inference_backend: "docker" });
assert.equal(docker.provider, "anthropic");
assert.equal(docker.inference_backend, "docker");
assert.equal(await backend.createOAuthAccount(admin, { provider: "openai" }).catch((error) => error.code), "unsupported_provider");
assert.equal(await backend.createOAuthAccount(admin, { provider: "claude", auth_kind: "api_key" }).catch((error) => error.code), "unsupported_auth_kind");
assert.equal(await backend.createOAuthAccount(admin, { provider: "claude", inference_backend: "direct" }).catch((error) => error.code), "unsupported_inference_backend");
assert.equal(await backend.updateOAuthAccount(admin, canonical.id, { provider: "openai" }).catch((error) => error.code), "unsupported_provider");
assert.equal((await backend.updateOAuthAccount(admin, canonical.id, { provider: "claude" })).provider, "anthropic");
assert.equal(await backend.createCollection("oauthAccounts", { provider: "openai", label: "legacy" }).catch((error) => error.code), "unsupported_provider");
const generic = await backend.createCollection("oauthAccounts", { provider: "claude", label: "generic" });
assert.equal(generic.provider, "anthropic");
assert.equal(await backend.updateCollection("oauthAccounts", generic.id, { provider: "openai" }).catch((error) => error.code), "unsupported_provider");
assert.equal((await backend.updateCollection("oauthAccounts", generic.id, { provider: "claude" })).provider, "anthropic");
const legacy = await backend.store.insert("oauthAccounts", { id: "legacy-openai", provider: "openai", status: "active", label: "legacy" });
assert.equal((await backend.listCollection("oauthAccounts")).items.some((item) => item.id === legacy.id), false);
assert.equal((await backend.listOAuthAccounts(admin)).accounts.some((item) => item.id === legacy.id), false);
assert.equal(await backend.updateCollection("oauthAccounts", legacy.id, { label: "mutated" }).catch((error) => error.code), "oauth_account_not_found");
assert.equal(await backend.deleteOAuthAccount(admin, legacy.id).catch((error) => error.code), "oauth_account_not_found");
assert.equal(await backend.deleteCollection("oauthAccounts", legacy.id).catch((error) => error.code), "oauth_account_not_found");
assert.equal(await backend.updateOAuthAccount(admin, legacy.id, { label: "mutated" }).catch((error) => error.code), "oauth_account_not_found");
assert.equal(await backend.oauthAction(admin, legacy.id, "refresh").catch((error) => error.code), "oauth_account_not_found");
assert.equal((await backend.oauthSummary(admin)).account_count, 3);
assert.equal((await backend.oauthUsageWindows(admin, [legacy.id])).total_accounts, 0);
assert.deepEqual(await backend.store.get("oauthAccounts", legacy.id), legacy, "legacy persisted record stays untouched for rollback");
console.log("claude-only backend: PASS");
} finally {
  await rm(root, { recursive: true, force: true });
}
