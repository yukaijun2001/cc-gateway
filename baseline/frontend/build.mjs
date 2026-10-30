#!/usr/bin/env node
/** Reassemble the source-level declarations in their original evaluation order. */
import { createHash } from "node:crypto";
import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PARTS = path.join(ROOT, "source", "parts");
const OUTPUT = path.join(ROOT, "public", "assets", "index-CSkK2mlg.js");
const LOCAL_OUTPUT = path.join(ROOT, "public", "assets", "app-local.js");
const manifest = JSON.parse(await readFile(path.join(PARTS, "slices.json"), "utf8"));
const localManifest = JSON.parse(await readFile(path.join(ROOT, "source", "local-overrides", "manifest.json"), "utf8"));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

if (!Array.isArray(manifest.parts) || !manifest.parts.length) throw Error("empty source manifest");
const chunks = [];
let charOffset = 0;
let byteOffset = 0;
for (const [index, part] of manifest.parts.entries()) {
  if (!/^[0-9]{3}-[^/]+\.js$/.test(part.file) || Number(part.file.slice(0, 3)) !== index) {
    throw Error(`unsafe or unordered source part: ${part.file}`);
  }
  if (part.start !== charOffset) throw Error(`gap or overlap before ${part.file}: ${part.start} != ${charOffset}`);
  const body = await readFile(path.join(PARTS, part.file));
  if (body.length !== part.bytes || sha(body) !== part.sha256) throw Error(`part drift: ${part.file}`);
  chunks.push(body);
  charOffset += body.toString("utf8").length;
  byteOffset += body.length;
  if (part.end !== charOffset) throw Error(`manifest end mismatch: ${part.file}`);
}
const output = Buffer.concat(chunks);
if (byteOffset !== manifest.chunkBytes || output.length !== manifest.chunkBytes || sha(output) !== manifest.chunkSha256) {
  throw Error("assembled source differs from pinned pretty chunk");
}
const localParts = new Set(localManifest.parts);
if (localParts.size !== localManifest.parts.length || [...localParts].some((file) => !manifest.parts.some((part) => part.file === file))) {
  throw Error("invalid local override inventory");
}
const localChunks = await Promise.all(manifest.parts.map((part, index) => localParts.has(part.file)
  ? readFile(path.join(ROOT, "source", "local-overrides", part.file))
  : chunks[index]));
const localOutput = Buffer.concat([Buffer.from(localManifest.imports), ...localChunks]);
if (process.argv.includes("--check")) {
  const current = await readFile(OUTPUT);
  if (!current.equals(output)) throw Error("built output is stale; run npm run build");
  if (!(await readFile(LOCAL_OUTPUT)).equals(localOutput)) throw Error("local application output is stale; run npm run build");
  console.log(`PASS: ${manifest.parts.length} source parts match ${OUTPUT} (${sha(output)})`);
  console.log(`PASS: ${localParts.size} registered local override matches ${LOCAL_OUTPUT} (${sha(localOutput)})`);
} else {
  for (const [destination, bytes] of [[OUTPUT, output], [LOCAL_OUTPUT, localOutput]]) {
    const temporary = `${destination}.${process.pid}.tmp`;
    try {
      await writeFile(temporary, bytes, { flag: "wx" });
      await rename(temporary, destination);
    } catch (error) {
      await unlink(temporary).catch(() => {});
      throw error;
    }
  }
  console.log(`Built ${OUTPUT} from ${manifest.parts.length} source parts (${output.length} bytes; sha256 ${sha(output)})`);
  console.log(`Built ${LOCAL_OUTPUT} with ${localParts.size} registered local override (${localOutput.length} bytes; sha256 ${sha(localOutput)})`);
}
