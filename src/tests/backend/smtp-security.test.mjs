import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { readSmtpConfig, saveSmtpConfig, publicSmtpConfig } from "../../backend/smtp.mjs";

const exec = promisify(execFile);
const mail = { to: "ops@example.test", subject: "Local TLS fixture", text: "Test delivery only" };

async function fixture(kind, credentials) {
  const sockets = new Set(), events = { auth: [], delivered: 0, upgrades: 0 };
  const track = socket => { sockets.add(socket); socket.on("error", () => {}); socket.on("close", () => sockets.delete(socket)); };
  function dialogue(socket, greet = true) {
    let buffer = "", data = false;
    if (greet) socket.write("220 localhost ESMTP test\r\n");
    const onData = chunk => {
      buffer += chunk.toString("utf8");
      while (buffer.includes("\r\n")) {
        const index = buffer.indexOf("\r\n"), line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (data) { if (line === ".") { data = false; events.delivered++; socket.write("250 queued\r\n"); } continue; }
        const [command, method, payload] = line.split(" ");
        if (command === "EHLO" || command === "HELO") socket.write(`250-localhost\r\n${kind === "starttls" && !socket.encrypted ? "250-STARTTLS\r\n" : ""}250 AUTH PLAIN\r\n`);
        else if (command === "STARTTLS" && kind === "starttls") {
          socket.removeListener("data", onData);
          socket.write("220 ready for TLS\r\n");
          const upgraded = new tls.TLSSocket(socket, { isServer: true, secureContext: tls.createSecureContext(credentials) });
          track(upgraded); events.upgrades++; dialogue(upgraded, false);
          return;
        } else if (command === "STARTTLS") socket.write("454 TLS unavailable\r\n");
        else if (command === "AUTH") {
          const parts = method === "PLAIN" ? Buffer.from(payload || "", "base64").toString().split("\0") : [];
          const valid = parts.at(-2) === "fixture" && parts.at(-1) === " local-only-password ";
          events.auth.push({ encrypted: Boolean(socket.encrypted), valid });
          socket.write(valid ? "235 authenticated\r\n" : "535 authentication failed\r\n");
        } else if (command === "DATA") { data = true; socket.write("354 end with dot\r\n"); }
        else if (command === "QUIT") socket.end("221 bye\r\n");
        else socket.write("250 ok\r\n");
      }
    };
    socket.on("data", onData);
  }
  const server = kind === "implicit" ? tls.createServer(credentials, socket => dialogue(socket)) : net.createServer(socket => dialogue(socket));
  server.on("connection", track);
  server.on("tlsClientError", () => {});
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    events, port: server.address().port,
    async close() { for (const socket of sockets) socket.destroy(); await new Promise(resolve => server.close(resolve)); },
  };
}

export async function runSmtpSecurityChecks() {
  const directory = await mkdtemp(path.join(tmpdir(), "gateway-smtp-tls-"));
  const previousKey = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  const keyPath = path.join(directory, "key.pem"), certPath = path.join(directory, "cert.pem");
  try {
    process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "smtp-security-test-only-encryption-key";
    const state = { settings: [] };
    const store = { collection: async () => structuredClone(state.settings), transact: async fn => fn(state) };
    const configuration = { host: "smtp.example.test", port: 587, from: "gateway@example.test", username: "fixture", password: " local-only-password " };
    await saveSmtpConfig(store, configuration);
    assert.equal((await readSmtpConfig(store)).password, configuration.password, "password whitespace must survive encrypted persistence");
    await saveSmtpConfig(store, { password: "", from: "changed@example.test" });
    assert.equal((await readSmtpConfig(store)).password, configuration.password);
    await assert.rejects(saveSmtpConfig(store, { password: 123 }), error => error.code === "smtp_password_invalid");
    const before = JSON.stringify(state);
    process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "different-test-key";
    const unreadable = publicSmtpConfig(await readSmtpConfig(store));
    assert.equal(unreadable.configured, false);
    assert.equal(unreadable.credentials_readable, false);
    assert.equal(unreadable.password_configured, true);
    await assert.rejects(saveSmtpConfig(store, { from: "another@example.test" }), error => error.code === "smtp_credentials_unreadable");
    await assert.rejects(saveSmtpConfig(store, { username: "" }), error => error.code === "smtp_credentials_unreadable");
    assert.equal(JSON.stringify(state), before, "failed decryption must not silently erase saved credentials");
    process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "smtp-security-test-only-encryption-key";
    const emptyStore = { collection: async () => [] };
    const env = { SMTP_HOST: configuration.host, SMTP_PORT: "587", SMTP_FROM: configuration.from, SMTP_USER: configuration.username, SMTP_PASS: configuration.password, SECRET_FILES_DIR: directory };
    assert.equal((await readSmtpConfig(emptyStore, { env })).password, configuration.password);
    const passwordFile = path.join(directory, "smtp_pass");
    await writeFile(passwordFile, configuration.password + "\n", { mode: 0o600 });
    delete env.SMTP_PASS; env.SMTP_PASS_FILE = passwordFile;
    assert.equal((await readSmtpConfig(emptyStore, { env })).password, configuration.password);

    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath, "-out", certPath, "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost"], { stdio: "pipe" });
    const credentials = { key: await readFile(keyPath), cert: await readFile(certPath) };
    const moduleUrl = new URL("../../backend/smtp.mjs", import.meta.url).href;
    const childProgram = `import { sendSmtpMail } from ${JSON.stringify(moduleUrl)}; const result = await sendSmtpMail(JSON.parse(process.argv[1]), ${JSON.stringify(mail)}, { allowInsecureForTests: true }); console.log(JSON.stringify(result));`;
    async function deliver(config, trusted = true) {
      const childEnv = { ...process.env, NODE_ENV: "production" };
      delete childEnv.NODE_TLS_REJECT_UNAUTHORIZED;
      delete childEnv.NODE_EXTRA_CA_CERTS;
      if (trusted) childEnv.NODE_EXTRA_CA_CERTS = certPath;
      const { stdout } = await exec(process.execPath, ["--input-type=module", "--eval", childProgram, JSON.stringify(config)], { env: childEnv, timeout: 15000, maxBuffer: 65536 });
      return JSON.parse(stdout.trim());
    }
    for (const kind of ["implicit", "starttls"]) {
      const sink = await fixture(kind, credentials);
      try {
        const config = { ...configuration, host: "localhost", port: sink.port, secure: kind === "implicit", require_tls: true, timeout_ms: 3000 };
        const accepted = await deliver(config);
        assert.equal(accepted.ok, true, `${kind}: ${JSON.stringify(accepted)}`);
        assert.equal(accepted.status, "accepted_by_smtp");
        assert.equal(sink.events.delivered, 1);
        assert.deepEqual(sink.events.auth, [{ encrypted: true, valid: true }]);
        if (kind === "starttls") assert.equal(sink.events.upgrades, 1);
        const rejected = await deliver(config, false);
        assert.equal(rejected.ok, false);
        assert.equal(rejected.error, "smtp_tls_failed");
        assert.equal(rejected.retryable, false);
        assert.equal(sink.events.auth.length, 1, "untrusted certificate must prevent AUTH even with the test bypass flag in production");
        assert.equal(sink.events.delivered, 1);
        const denied = await deliver({ ...config, password: "wrong-test-password" });
        assert.equal(denied.error, "smtp_auth_failed");
        assert.equal(denied.retryable, false);
        assert.equal(sink.events.delivered, 1);
      } finally { await sink.close(); }
    }
    const plaintext = await fixture("no-starttls", credentials);
    try {
      const rejected = await deliver({ ...configuration, host: "localhost", port: plaintext.port, secure: false, require_tls: true, timeout_ms: 3000 });
      assert.equal(rejected.ok, false);
      assert.equal(rejected.error, "smtp_tls_failed");
      assert.equal(plaintext.events.auth.length, 0, "mandatory STARTTLS must fail before credentials are sent");
      assert.equal(plaintext.events.delivered, 0);
    } finally { await plaintext.close(); }
    console.log("smtp security: PASS (exact passwords, encrypted credential preservation, env/file secrets, real TLS/STARTTLS, certificate rejection, AUTH failure, no plaintext downgrade)");
  } finally {
    if (previousKey === undefined) delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY; else process.env.OAUTH_TOKEN_ENCRYPTION_KEY = previousKey;
    await rm(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runSmtpSecurityChecks();
