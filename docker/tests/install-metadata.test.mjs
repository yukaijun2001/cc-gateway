import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, copyFile, writeFile, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const source = fileURLToPath(new URL("../", import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "gateway-installer-metadata-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const docker = path.join(root, "docker");
  const bin = path.join(root, "bin");
  await mkdir(path.join(docker, "scripts"), { recursive: true });
  await mkdir(path.join(docker, "secrets"));
  await mkdir(bin);
  for (const name of ["scripts/common.sh", "scripts/bootstrap-docker.sh", "scripts/install.sh", ".env.example", "compose.yml"]) await copyFile(path.join(source, name), path.join(docker, name));
  const envFile = path.join(docker, ".env");
  await writeFile(envFile, "PUBLIC_BASE_URL=http://localhost\nSECRETS_DIR=./secrets\nUSER_SETTING=preserve\nAPP_DEPLOYED_AT=2020-01-01T00:00:00Z\nAPP_COMMIT=" + "b".repeat(40) + "\n");
  for (const name of ["postgres_password", "redis_password", "oauth_token_encryption_key", "license_public_key"]) await writeFile(path.join(docker, "secrets", name), `preserved-${name}`);
  await writeFile(path.join(bin, "docker"), `#!/bin/sh
printf '%s|timestamp=%s\\n' "$*" "\${APP_DEPLOYED_AT-}" >> "$MOCK_CALLS"
case "$*" in
  *'up --help'*) printf '%s\\n' --wait-timeout ;;
  *'build --build-arg'*) [ "\${MOCK_BUILD_FAILURE-}" != 1 ] || exit 24 ;;
esac
exit 0
`, { mode: 0o755 });
  await writeFile(path.join(bin, "uname"), "#!/bin/sh\nprintf '%s\\n' Darwin\n", { mode: 0o755 });
  // No host package-manager, daemon or real Git operation can be reached.
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, MOCK_CALLS: path.join(root, "calls"), APP_DEPLOYED_AT: "1999-01-01T00:00:00Z" };
  delete env.SECRETS_DIR;
  return { root, docker, envFile, env, run: () => spawnSync("bash", [path.join(docker, "scripts/install.sh"), "--skip-verify"], { env, encoding: "utf8", timeout: 10000 }) };
}

test("installer records actual apply time, passes a real revision, preserves business config and initializes only missing license secrets", async t => {
  const f = await fixture(t);
  const result = f.run();
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const content = await readFile(f.envFile, "utf8");
  assert.match(content, /^USER_SETTING=preserve$/m);
  const timestamp = content.match(/^APP_DEPLOYED_AT=(.*)$/m)?.[1];
  assert.ok(Date.now() - Date.parse(timestamp) < 10000);
  const calls = await readFile(f.env.MOCK_CALLS, "utf8");
  assert.ok(calls.includes(`build --build-arg APP_COMMIT=${"b".repeat(40)} gateway`));
  assert.match(calls, new RegExp(`up -d --wait --wait-timeout 900\\|timestamp=${timestamp.replaceAll(".", "\\.")}`));
  assert.equal(await readFile(path.join(f.docker, "secrets/license_public_key"), "utf8"), "preserved-license_public_key");
  assert.equal(await readFile(path.join(f.docker, "secrets/license_api_key"), "utf8"), "");
  assert.equal((await stat(path.join(f.docker, "secrets/license_api_key"))).mode & 0o777, 0o444);
  assert.equal((await stat(path.join(f.docker, "secrets"))).mode & 0o777, 0o700);
});

test("failed build leaves previous deployment time untouched and does not apply containers", async t => {
  const f = await fixture(t);
  f.env.MOCK_BUILD_FAILURE = "1";
  const result = f.run();
  assert.notEqual(result.status, 0);
  assert.match(await readFile(f.envFile, "utf8"), /^APP_DEPLOYED_AT=2020-01-01T00:00:00Z$/m);
  assert.ok(!(await readFile(f.env.MOCK_CALLS, "utf8")).includes("up -d"));
});
