import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "claude-rebuild-auth-hardening-"));
let now = Date.parse("2026-01-01T00:00:00.000Z");
const env = {
  NODE_ENV: "test",
  VERIFICATION_RESEND_COOLDOWN_MS: "60000",
};
const service = await createBackend({
  dataFile: path.join(dir, "state.json"),
  env,
  clock: () => now,
});

const existing = await service.register({ email: "existing@example.test", username: "existing", password: "correct-horse" });
const first = await service.sendVerificationCode("existing@example.test", { exposeCode: true });
const unknown = await service.sendVerificationCode("unknown@example.test", { exposeCode: true });
assert.equal(first.isNewUser, false);
assert.equal(unknown.isNewUser, false, "send-code must not disclose account existence");
assert.match(first.code, /^\d{6}$/);
assert.match(unknown.code, /^\d{6}$/);

await assert.rejects(
  () => service.sendVerificationCode("unknown@example.test", { exposeCode: true }),
  (error) => error?.status === 429 && error?.code === "verification_cooldown" && Number(error?.details?.retry_after) >= 1,
);

now += 60_001;
const afterCooldown = await service.sendVerificationCode("unknown@example.test", { exposeCode: true });
assert.match(afterCooldown.code, /^\d{6}$/);

// A consumed challenge is pruned when a later challenge is issued.  Valid,
// unconsumed registration tokens remain available until their own expiry.
const consumed = await service.issueEmailVerification("cleanup@example.test", { exposeCode: true });
const consumedToken = await service.verifyEmailCode("cleanup@example.test", consumed.code);
await service.register({ email: "cleanup@example.test", username: "cleanup-user", verifiedToken: consumedToken.verifiedToken });
now += 60_001;
await service.issueEmailVerification("cleanup-other@example.test", { exposeCode: true });
const cleanupRows = await service.store.find("verificationChallenges");
assert.equal(cleanupRows.some((item) => item.email === "cleanup@example.test" && item.consumed_at), false);
assert.ok(existing.accessToken);

console.log("auth hardening: PASS");
