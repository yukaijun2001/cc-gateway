import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readFile, readdir, writeFile, chmod, cp, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const sourceDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function fixture({ env = null, secrets = false, reflectors = {} } = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), "license-installer-test-"));
  const app = path.join(root, "license-issuer");
  const bin = path.join(root, "fake-bin");
  await mkdir(app, { recursive: true });
  await mkdir(bin);
  for (const file of ["docker_install.sh", "compose.yml", ".env.example"]) {
    await cp(path.join(sourceDir, file), path.join(app, file));
  }
  await chmod(path.join(app, "docker_install.sh"), 0o755);
  if (env !== null) await writeFile(path.join(app, ".env"), env, { mode: 0o600 });
  if (secrets) {
    await mkdir(path.join(app, "secrets"));
    await writeFile(path.join(app, "secrets", "keep-me"), "secret sentinel\n");
  }

  const commandLog = path.join(root, "commands.log");
  const docker = `#!/bin/sh
printf 'docker %s\\n' "$*" >> "$COMMAND_LOG"
if [ "$1" = compose ] && [ "$2" = version ]; then exit 0; fi
if [ "$1" = info ]; then exit 0; fi
if [ "$1" = compose ]; then exit 0; fi
exit 0
`;
  const openssl = `#!/bin/sh
printf 'openssl %s\\n' "$*" >> "$COMMAND_LOG"
case "$1" in
  rand) printf 'fake-database-password\\n' ;;
  genpkey)
    out=""
    while [ "$#" -gt 0 ]; do if [ "$1" = -out ]; then out="$2"; shift 2; else shift; fi; done
    [ -n "$out" ] || exit 2
    printf 'fake-signing-private-key\\n' > "$out"
    ;;
  pkey)
    out=""
    while [ "$#" -gt 0 ]; do if [ "$1" = -out ]; then out="$2"; shift 2; else shift; fi; done
    [ -n "$out" ] || exit 2
    printf 'fake-public-key\\n' > "$out"
    ;;
  *) exit 2 ;;
esac
`;
  const curl = `#!/bin/sh
printf 'curl %s\\n' "$*" >> "$COMMAND_LOG"
url=""
for arg in "$@"; do case "$arg" in http://*|https://*) url="$arg";; esac; done
case "$url" in
  https://api.ipify.org|https://api.ipify.org/)
    [ "$MOCK_IPIFY" != FAIL ] || exit 28
    printf '%s' "$MOCK_IPIFY"
    ;;
  https://checkip.amazonaws.com|https://checkip.amazonaws.com/)
    [ "$MOCK_CHECKIP" != FAIL ] || exit 28
    printf '%s\\n' "$MOCK_CHECKIP"
    ;;
  http://127.0.0.1:*/healthz|http://127.0.0.1:*/public-key) exit 0 ;;
  *) printf 'unexpected curl URL: %s\\n' "$url" >&2; exit 2 ;;
esac
`;
  for (const [name, body] of Object.entries({ docker, openssl, curl })) {
    const file = path.join(bin, name);
    await writeFile(file, body, { mode: 0o755 });
    await chmod(file, 0o755);
  }
  const resultEnv = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    COMMAND_LOG: commandLog,
    MOCK_IPIFY: reflectors.ipify ?? "FAIL",
    MOCK_CHECKIP: reflectors.checkip ?? "FAIL",
  };
  return {
    root, app, commandLog,
    run(args = []) {
      return spawnSync(path.join(app, "docker_install.sh"), args, {
        cwd: app, env: resultEnv, encoding: "utf8", timeout: 15000,
      });
    },
    async cleanup() { await rm(root, { recursive: true, force: true }); },
  };
}

async function withFixture(options, fn) {
  const f = await fixture(options);
  try { await fn(f); } finally { await f.cleanup(); }
}

test("installer deploys the agreed public IPv4 from both reflectors", async () => {
  await withFixture({ reflectors: { ipify: "1.1.1.1", checkip: "1.1.1.1" } }, async f => {
    const result = f.run();
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /1\.1\.1\.1/);
    const env = await readFile(path.join(f.app, ".env"), "utf8");
    assert.match(env, /^ISSUER_ISSUER=http:\/\/1\.1\.1\.1:8787$/m);
    assert.match(env, /^ISSUER_HOST_PORT=8787$/m);
    assert.match(env, /^ISSUER_BIND=0\.0\.0\.0$/m);
    const log = await readFile(f.commandLog, "utf8");
    assert.match(log, /curl -4fsS --connect-timeout 3 --max-time 6 https:\/\/api\.ipify\.org/);
    assert.match(log, /curl -4fsS --connect-timeout 3 --max-time 6 https:\/\/checkip\.amazonaws\.com/);
    assert.match(log, /docker compose .* up -d --build --wait issuer/);
  });
});

test("installer can deploy using the one available reflector", async () => {
  await withFixture({ reflectors: { ipify: "FAIL", checkip: "8.8.8.8" } }, async f => {
    const result = f.run();
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /8\.8\.8\.8/);
    assert.match(await readFile(path.join(f.app, ".env"), "utf8"), /^ISSUER_ISSUER=http:\/\/8\.8\.8\.8:8787$/m);
  });
});

for (const [name, reflectors] of [
  ["disagree", { ipify: "1.1.1.1", checkip: "8.8.8.8" }],
  ["both fail", { ipify: "FAIL", checkip: "FAIL" }],
]) {
  test(`installer stops on reflector ${name} without creating or modifying env/secrets`, async () => {
    const originalEnv = "# keep existing config\nISSUER_ISSUER=http://192.0.2.9:8787\n";
    await withFixture({ env: originalEnv, secrets: true, reflectors }, async f => {
      const beforeSecret = await readFile(path.join(f.app, "secrets", "keep-me"), "utf8");
      const result = f.run();
      assert.notEqual(result.status, 0, result.stdout);
      assert.match(result.stderr + result.stdout, /--public-url|reflector|IP.*differ/i);
      assert.equal(await readFile(path.join(f.app, ".env"), "utf8"), originalEnv);
      assert.equal(await readFile(path.join(f.app, "secrets", "keep-me"), "utf8"), beforeSecret);
      assert.deepEqual(await readdir(path.join(f.app, "secrets")), ["keep-me"]);
      assert.doesNotMatch(await readFile(f.commandLog, "utf8"), /openssl/);
      assert.doesNotMatch(await readFile(f.commandLog, "utf8"), /compose .* up /);
    });
  });
}

test("failed detection does not create a new env file or secrets directory", async () => {
  await withFixture({ reflectors: { ipify: "FAIL", checkip: "FAIL" } }, async f => {
    const result = f.run();
    assert.notEqual(result.status, 0, result.stdout);
    await assert.rejects(stat(path.join(f.app, ".env")), { code: "ENOENT" });
    await assert.rejects(stat(path.join(f.app, "secrets")), { code: "ENOENT" });
  });
});

test("private or malformed reflector values are not accepted as a public address", async () => {
  await withFixture({ reflectors: { ipify: "192.168.1.22", checkip: "not-an-ip" } }, async f => {
    const result = f.run();
    assert.notEqual(result.status, 0, result.stdout);
    assert.match(result.stderr + result.stdout, /Could not detect a public IPv4/);
    await assert.rejects(stat(path.join(f.app, ".env")), { code: "ENOENT" });
    await assert.rejects(stat(path.join(f.app, "secrets")), { code: "ENOENT" });
  });
});

test("explicit public-url override skips public-IP reflectors", async () => {
  await withFixture({ reflectors: { ipify: "FAIL", checkip: "FAIL" } }, async f => {
    const result = f.run(["--public-url", "http://1.0.0.1:8899"]);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /http:\/\/1\.0\.0\.1:8899/);
    const env = await readFile(path.join(f.app, ".env"), "utf8");
    assert.match(env, /^ISSUER_ISSUER=http:\/\/1\.0\.0\.1:8899$/m);
    assert.match(env, /^ISSUER_HOST_PORT=8899$/m);
    const log = await readFile(f.commandLog, "utf8");
    assert.doesNotMatch(log, /https:\/\/api\.ipify\.org|https:\/\/checkip\.amazonaws\.com/);
    assert.match(log, /curl .*http:\/\/127\.0\.0\.1:8899\/healthz/);
  });
});
