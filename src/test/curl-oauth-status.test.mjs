import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const transportUrl = new URL("../../server/compat/backend/curl-fetch.mjs", import.meta.url).href;
const connect = "HTTP/1.1 200 Connection established\r\nX-Proxy-Only: ignored\r\n\r\n";
const interim = "HTTP/1.1 100 Continue\r\nX-Interim-Only: ignored\r\n\r\n";

// Exercise the real curlFetch stream/parser with a local executable fixture.
// The fixture only writes bytes; it cannot contact an OAuth service or proxy.
// Each runner imports the adapter after CURL_BIN is set in its isolated env.
async function fixture(t, { prefix, status, reason = "", body }) {
  const directory = await mkdtemp(join(tmpdir(), "curl-oauth-status-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const executable = join(directory, "fixture-curl.mjs");
  const responseFile = join(directory, "response.txt");
  const callsFile = join(directory, "calls.jsonl");
  const encoded = JSON.stringify(body);
  await writeFile(responseFile, `${prefix}HTTP/2 ${status}${reason ? ` ${reason}` : ""}\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(encoded)}\r\nX-Final-Response: yes\r\n\r\n${encoded}`, { mode: 0o600 });
  await writeFile(executable, `#!/usr/bin/env node
import { appendFileSync, readFileSync } from "node:fs";
for await (const chunk of process.stdin) { /* drain the fake request */ }
appendFileSync(process.env.FIXTURE_CALLS, JSON.stringify(process.argv.slice(2)) + "\\n");
process.stdout.write(readFileSync(process.env.FIXTURE_RESPONSE));
`, { mode: 0o700 });

  const script = `
    const { curlFetch } = await import(${JSON.stringify(transportUrl)});
    const response = await curlFetch("https://oauth-fixture.invalid/token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grant_type: "authorization_code", code: "fixture-code" }),
    });
    console.log(JSON.stringify({ status: response.status, ok: response.ok,
      headers: Object.fromEntries(response.headers), body: await response.json() }));
  `;
  const { stdout, stderr } = await run(process.execPath, ["--input-type=module", "-e", script], {
    env: {
      PATH: dirname(process.execPath), HOME: directory, TMPDIR: directory,
      CURL_BIN: executable, FIXTURE_RESPONSE: responseFile, FIXTURE_CALLS: callsFile,
    },
    timeout: 10000,
  });
  assert.equal(stderr, "");
  const result = JSON.parse(stdout);
  const calls = (await readFile(callsFile, "utf8")).trim().split("\n").map(JSON.parse);
  assert.equal(calls.length, 1, "Each exchange must spawn curl exactly once");
  assert.ok(!calls[0].some((arg) => arg.startsWith("--retry")), "curl must not silently retry an authorization code");
  assert.equal(calls[0].at(-1), "https://oauth-fixture.invalid/token");
  const config = calls[0][calls[0].indexOf("--config") + 1];
  assert.ok(config);
  await assert.rejects(access(config), { code: "ENOENT" });
  assert.equal(result.headers["x-proxy-only"], undefined);
  assert.equal(result.headers["x-interim-only"], undefined);
  assert.equal(result.headers["x-final-response"], "yes");
  return result;
}

for (const scenario of [
  { name: "CONNECT 200 and 100 Continue preserve the actual OAuth 429", prefix: connect + interim, status: 429, body: { error: { type: "rate_limit_error", message: "fixture limited" } } },
  { name: "100 Continue preserves an OAuth 400 instead of manufacturing 429", prefix: interim, status: 400, body: { error: "invalid_grant" } },
  { name: "CONNECT 200 and 100 Continue preserve an OAuth 200 success", prefix: connect + interim, status: 200, body: { access_token: "fixture-token-never-real", expires_in: 3600 } },
]) {
  test(scenario.name, { skip: process.platform === "win32" }, async (t) => {
    const result = await fixture(t, scenario);
    assert.equal(result.status, scenario.status);
    assert.equal(result.ok, scenario.status === 200);
    assert.deepEqual(result.body, scenario.body);
  });
}

test("OAuth curl mode pins HTTP/1.1, emits Connection: close and decodes responses", { skip: process.platform === "win32" }, async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "curl-oauth-shape-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const executable = join(directory, "fixture-curl.mjs");
  const callsFile = join(directory, "calls.jsonl");
  const responseFile = join(directory, "response.txt");
  await writeFile(responseFile, "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n\r\n{\"error\":\"invalid_grant\"}", { mode: 0o600 });
  await writeFile(executable, `#!/usr/bin/env node
import { appendFileSync, readFileSync } from "node:fs";
const args = process.argv.slice(2);
let body = "";
for await (const chunk of process.stdin) body += chunk;
const configPath = args[args.indexOf("--config") + 1];
appendFileSync(process.env.FIXTURE_CALLS, JSON.stringify({ args, config: readFileSync(configPath, "utf8") }) + "\\n");
process.stdout.write(readFileSync(process.env.FIXTURE_RESPONSE));
`, { mode: 0o700 });
  const script = `
    const { curlFetch } = await import(${JSON.stringify(transportUrl)});
    const response = await curlFetch("https://oauth-fixture.invalid/token", {
      method: "POST", headers: { accept: "application/json, text/plain, */*", "content-type": "application/json", "user-agent": "axios/1.15.2", "accept-encoding": "gzip, compress, deflate, br", connection: "close" },
      body: "{}", httpVersion: "1.1", compressed: true, allowConnectionHeader: true,
    });
    console.log(JSON.stringify({ status: response.status, body: await response.json() }));
  `;
  const { stdout, stderr } = await run(process.execPath, ["--input-type=module", "-e", script], {
    env: { PATH: dirname(process.execPath), HOME: directory, TMPDIR: directory, CURL_BIN: executable, FIXTURE_CALLS: callsFile, FIXTURE_RESPONSE: responseFile },
    timeout: 10000,
  });
  assert.equal(stderr, "");
  assert.deepEqual(JSON.parse(stdout), { status: 400, body: { error: "invalid_grant" } });
  const [{ args, config }] = (await readFile(callsFile, "utf8")).trim().split("\n").map(JSON.parse);
  assert.ok(args.includes("--http1.1"));
  assert.ok(!args.includes("--http2"));
  assert.ok(args.includes("--compressed"));
  assert.match(config, /header = "connection: close"/i);
});
