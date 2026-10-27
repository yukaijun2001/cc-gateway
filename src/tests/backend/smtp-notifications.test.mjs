import assert from "node:assert/strict";
import net from "node:net";
import { once } from "node:events";
import { emptyState } from "../../backend/schema.mjs";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";
import { BackendService } from "../../backend/service.mjs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { JsonStore } from "../../backend/store.mjs";
import { readSmtpConfig, saveSmtpConfig } from "../../backend/smtp.mjs";
import { runSmtpSecurityChecks } from "./smtp-security.test.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "smtp-integration-test-key-32-bytes-long";
process.env.NODE_ENV = "test";
const state = emptyState();
const store = {
  async read() { return structuredClone(state); },
  async collection(name) { return structuredClone(state[name] || []); },
  async transact(mutator) { return mutator(state); },
};

let delivered = 0, rejectRecipients = false;
const smtp = net.createServer(socket => {
  socket.setEncoding("utf8");
  socket.write("220 localhost ESMTP test sink\r\n");
  let buffer = "", inData = false, acceptedRecipient = false;
  socket.on("data", chunk => {
    buffer += chunk;
    while (buffer.includes("\r\n")) {
      const end = buffer.indexOf("\r\n"), line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (inData) {
        if (line === ".") { inData = false; delivered += 1; socket.write("250 queued\r\n"); }
        continue;
      }
      const command = line.split(" ", 1)[0].toUpperCase();
      if (command === "EHLO" || command === "HELO") socket.write("250-localhost\r\n250 PIPELINING\r\n");
      else if (command === "MAIL") { acceptedRecipient = false; socket.write("250 ok\r\n"); }
      else if (command === "RCPT" && rejectRecipients) socket.write("451 try again later\r\n");
      else if (command === "RCPT") { acceptedRecipient = true; socket.write("250 ok\r\n"); }
      else if (command === "DATA" && !acceptedRecipient) socket.write("503 need valid recipient\r\n");
      else if (command === "DATA") { inData = true; socket.write("354 end with dot\r\n"); }
      else if (command === "QUIT") { socket.write("221 bye\r\n"); socket.end(); }
      else socket.write("250 ok\r\n");
    }
  });
});
smtp.listen(0, "127.0.0.1");
await once(smtp, "listening");

async function call(method, pathname, body = {}, user = { id: "admin", role: "admin" }) {
  let response;
  const json = (_res, status, value) => { response = { status, body: value }; return value; };
  const error = (_res, status, code, message) => { response = { status, body: { error: code, message } }; return response.body; };
  await handleMonitoringApi({ req: { method, body }, res: {}, u: user, url: new URL(`http://local${pathname}`), store, json, error, readJson: async () => body });
  return response;
}

try {
  const blank = await call("GET", "/admin/settings/smtp");
  assert.equal(blank.status, 200);
  assert.equal(blank.body.configured, false);
  const port = smtp.address().port;
  const saved = await call("PUT", "/admin/settings/smtp", { host: "127.0.0.1", port, secure: false, require_tls: false, from: "gateway@example.test", timeout_ms: 3000 });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.configured, true);
  assert.equal("password_enc" in saved.body, false);
  assert.equal("password" in saved.body, true);
  assert.equal(state.settings.find(row => row.key === "smtp_config").value.password, "");
  assert.equal(state.settings.some(row => row.key === "smtp_pass"), false);
  const settings = await call("GET", "/admin/settings");
  assert.equal(settings.body.some(row => String(row.key).startsWith("smtp_")), false);

  const tested = await call("POST", "/admin/settings/smtp/test", { recipient: "ops@example.test" });
  assert.equal(tested.status, 200);
  assert.equal(tested.body.ok, true);
  assert.equal(tested.body.status, "accepted_by_smtp");
  assert.equal(delivered, 1);

  const channel = await call("POST", "/admin/alerts/channels", { name: "Email ops", type: "email", recipients: ["ops@example.test"], enabled: true });
  assert.equal(channel.status, 201);
  assert.equal(channel.body.type, "email");
  assert.equal(channel.body.recipient_count, 1);
  assert.equal("recipients_enc" in channel.body, false);
  assert.equal(state.monitoring_alert_channels[0].recipients_enc.startsWith("v1."), true);
  const alertTest = await call("POST", `/admin/alerts/channels/${channel.body.id}/test`);
  assert.equal(alertTest.status, 200);
  assert.equal(alertTest.body.ok, true);
  assert.equal(alertTest.body.delivery.status, "sent");
  assert.equal(delivered, 2);

  const service = new BackendService(store, { env: { ...process.env, NODE_ENV: "test", ENABLE_DEVELOPMENT_ACCOUNTS: "false" } });
  const verification = await service.sendVerificationCode("new-user@example.test", { exposeCode: true });
  assert.equal(verification.code, "000000");
  assert.equal(delivered, 3, "verification codes must be sent through the configured SMTP transport");

  rejectRecipients = true;
  const rejected = await call("POST", `/admin/alerts/channels/${channel.body.id}/test`);
  assert.equal(rejected.body.ok, false);
  assert.equal(rejected.body.error, "smtp_temporary_failure");
  assert.equal(rejected.body.delivery.retryable, true);
  assert.equal(rejected.body.delivery.channel_type, "email");
  await assert.rejects(() => service.sendVerificationCode("failed@example.test"), error => error.status === 502 && error.code === "smtp_temporary_failure");
  assert.ok(state.verificationChallenges.find(row => row.email === "failed@example.test").consumed_at, "undelivered challenge must be invalidated");
  rejectRecipients = false;
  const retried = await call("POST", `/admin/alerts/deliveries/${rejected.body.delivery.id}/retry`);
  assert.equal(retried.body.ok, true);
  assert.equal(retried.body.delivery.attempts, 2);
  assert.equal(delivered, 4);
  const rule = await call("POST", "/admin/alerts/rules", { name: "Empty account pool", metric: "available_accounts", scope_type: "all", operator: "lt", threshold: 1, duration_seconds: 0, severity: "warning", channel_ids: [channel.body.id], enabled: true });
  assert.equal(rule.status, 201);
  await call("GET", "/admin/alerts/summary");
  assert.equal(delivered, 5, "real rule transition must send an email, not just a channel test");
  await call("GET", "/admin/alerts/summary");
  assert.equal(delivered, 5, "ongoing alert must not repeatedly send duplicate emails");

  for (const role of ["user", "vendor", "account_viewer"]) {
    assert.equal((await call("GET", "/admin/settings/smtp", {}, { id: role, role })).status, 403);
    assert.equal((await call("PUT", "/admin/settings/smtp", {}, { id: role, role })).status, 403);
  }
  assert.equal((await call("GET", "/admin/settings/smtp", {}, null)).status, 401);
  assert.equal((await call("PUT", "/admin/settings/smtp_config", { value: { password: "secret" } })).status, 400);
  assert.equal((await call("GET", "/admin/settings/smtp_config")).status, 404);

  const dir = await mkdtemp(path.join(tmpdir(), "gateway-smtp-"));
  try {
    const filename = path.join(dir, "state.json");
    const persisted = await new JsonStore(filename).init();
    await saveSmtpConfig(persisted, { host: "smtp.example.test", port: 587, from: "gateway@example.test", username: "mailer", password: "only-in-smtp-test", require_tls: true });
    assert.ok(!(await readFile(filename, "utf8")).includes("only-in-smtp-test"));
    const reopened = await new JsonStore(filename).init();
    const recovered = await readSmtpConfig(reopened);
    assert.equal(recovered.password, "only-in-smtp-test");
    const masked = await saveSmtpConfig(reopened, { password: "", from: "new-from@example.test" });
    assert.equal(masked.password, "");
    assert.equal(masked.password_configured, true);
    assert.equal((await readSmtpConfig(reopened)).password, "only-in-smtp-test");
    await assert.rejects(() => saveSmtpConfig(reopened, { host: "different.example.test" }), error => error.code === "smtp_credentials_required");
    await saveSmtpConfig(reopened, { username: "", clear_password: true });
    assert.equal((await readSmtpConfig(reopened)).password, "");
  } finally { await rm(dir, { recursive: true, force: true }); }

  const production = new BackendService({ async collection() { return []; } }, { env: { NODE_ENV: "production" } });
  await assert.rejects(() => production.sendVerificationCode("ops@example.test"), error => error.status === 503 && error.code === "smtp_not_configured");

  const invalid = await call("PUT", "/admin/settings/smtp", { host: "bad host", port, secure: false, from: "not-an-email" });
  assert.equal(invalid.status, 400);
  const reread = await call("GET", "/admin/settings/smtp");
  assert.equal(reread.body.host, "127.0.0.1", "failed update must not replace saved transport settings");
  await runSmtpSecurityChecks();
  console.log("smtp notifications: PASS (real SMTP sink, email alerts/retry, OTP delivery/failure, disk reopen, secret preservation/redaction, ACL, production fail-closed)");
} finally {
  smtp.close();
  if (process.env.NODE_ENV === "test") delete process.env.NODE_ENV;
  delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
}
