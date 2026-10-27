import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { writeBuildInfo } from "../scripts/write-build-info.mjs";

async function fixture(t, version = "0.1.0") {
  const dir = await mkdtemp(path.join(tmpdir(), "gateway-build-info-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const packageFile = path.join(dir, "package.json");
  const outputFile = path.join(dir, "build-info.json");
  await writeFile(packageFile, JSON.stringify({ version }));
  return { packageFile, outputFile };
}

test("build metadata records package version, exact revision and observed build time", async t => {
  const files = await fixture(t);
  const before = Date.now();
  const result = await writeBuildInfo({ ...files, revision: "A".repeat(40) });
  assert.equal(result.version, "0.1.0");
  assert.equal(result.commit, "a".repeat(40));
  assert.ok(Date.parse(result.builtAt) >= before && Date.parse(result.builtAt) <= Date.now());
  assert.deepEqual(JSON.parse(await readFile(files.outputFile, "utf8")), result);
  assert.equal(Object.hasOwn(result, "deployedAt"), false);
});

test("source archives without revision are explicitly unknown, not fake hashes", async t => {
  const files = await fixture(t, "1.2.3-beta.1+build.4");
  const result = await writeBuildInfo({ ...files, revision: "" });
  assert.equal(result.commit, null);
  assert.equal(result.version, "1.2.3-beta.1+build.4");
});

test("malformed revision fails without overwriting existing metadata", async t => {
  const files = await fixture(t);
  await writeFile(files.outputFile, "preserve-existing");
  await assert.rejects(writeBuildInfo({ ...files, revision: "short-sha-or-secret" }), /complete Git revision/);
  assert.equal(await readFile(files.outputFile, "utf8"), "preserve-existing");
});

test("invalid package version cannot masquerade as a production build", async t => {
  const files = await fixture(t, "rebuild");
  await assert.rejects(writeBuildInfo({ ...files, revision: "" }), /valid application version/);
});
