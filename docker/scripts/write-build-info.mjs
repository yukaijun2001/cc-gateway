#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function writeBuildInfo({ packageFile, outputFile, revision = process.env.APP_COMMIT || "", now = () => new Date() }) {
  const metadata = JSON.parse(await readFile(packageFile, "utf8"));
  if (typeof metadata.version !== "string" || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(metadata.version)) {
    throw new Error("package.json must contain a valid application version");
  }
  if (revision && !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(revision)) throw new Error("APP_COMMIT must be a complete Git revision or empty");
  const result = { version: metadata.version, commit: revision ? revision.toLowerCase() : null, builtAt: now().toISOString() };
  await writeFile(outputFile, `${JSON.stringify(result)}\n`, { mode: 0o644 });
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [packageFile, outputFile] = process.argv.slice(2);
  if (!packageFile || !outputFile) throw new Error("Usage: write-build-info.mjs PACKAGE_JSON OUTPUT_JSON");
  await writeBuildInfo({ packageFile, outputFile });
}
