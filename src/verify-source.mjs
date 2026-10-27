#!/usr/bin/env node
/** Verify active source assembly and unchanged captured assets. */
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(SRC, "public");
const MIRROR = path.join(SRC, "..", "mirror");
const expected = {
  "assets/index-CSkK2mlg.js": "8b44a6d43b1ef0da8846e571989d74501854e7d156cc06b335c846135fec48a0",
  "assets/index-BLD2d4ik.css": "3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c",
};
const ignoredMirror = new Set(["inventory.tsv", "mirror-manifest.json", "netcapture.tsv", "redirects.tsv", "urlpath-policy.json"]);

async function walk(root, rel = "") {
  const out = [];
  for (const item of await readdir(path.join(root, rel), { withFileTypes: true })) {
    const next = path.join(rel, item.name);
    if (item.isDirectory()) out.push(...await walk(root, next));
    else out.push(next);
  }
  return out;
}
function sha(data) { return createHash("sha256").update(data).digest("hex"); }
const problems = [];
const hasMirror = Boolean(await stat(MIRROR).catch(() => null));
const mirrorFiles = hasMirror ? (await walk(MIRROR)).filter((f) => !f.startsWith("_pretty/") && !ignoredMirror.has(f)) : [];
const publicFiles = await walk(PUBLIC);
for (const rel of mirrorFiles) {
  if (/\.html$/.test(rel) || rel === "assets/fonts.googleapis.com/css2@@h1cfc6bbbd4cf" || rel === "assets/index-CSkK2mlg.js") continue;
  const a = await readFile(path.join(MIRROR, rel));
  const b = await readFile(path.join(PUBLIC, rel)).catch(() => null);
  if (!b) problems.push(`missing public asset: ${rel}`);
  else if (!b.equals(a)) problems.push(`unexpected generated-byte change: ${rel}`);
}
if (publicFiles.length < 28) problems.push(`public asset inventory incomplete: ${publicFiles.length} < 28`);
// The capture remains immutable. Only explicitly registered local component
// overrides may differ in the application actually loaded by the HTML shell.
const localManifest = JSON.parse(await readFile(path.join(SRC, "source", "local-overrides", "manifest.json"), "utf8"));
const sourceManifest = JSON.parse(await readFile(path.join(SRC, "source", "parts", "slices.json"), "utf8"));
const overrides = new Set(localManifest.parts);
if (overrides.size !== localManifest.parts.length || [...overrides].some((file) => !sourceManifest.parts.some((part) => part.file === file))) {
  problems.push("invalid local override inventory");
}
const localBodies = await Promise.all(sourceManifest.parts.map((part) => readFile(path.join(SRC, "source", overrides.has(part.file) ? "local-overrides" : "parts", part.file))));
const expectedLocalApp = Buffer.concat([Buffer.from(localManifest.imports), ...localBodies]);
const actualLocalApp = await readFile(path.join(PUBLIC, "assets", "app-local.js")).catch(() => null);
if (!actualLocalApp?.equals(expectedLocalApp)) problems.push("local application does not equal captured parts plus registered overrides");
for (const entry of ["index.html", "admin-login/index.html", "auth/index.html", "auth/callback/index.html", "login/index.html", "register/index.html", "key-usage/index.html"]) {
  const html = await readFile(path.join(PUBLIC, entry), "utf8");
  if (!html.includes('/assets/app-local.js?v=system-license-7')) problems.push(`local application is not loaded by ${entry}`);
  if (html.includes("tls-profile-editor-navigation")) problems.push(`removed navigation adapter still loaded by ${entry}`);
}
const yamlRuntime = await readFile(path.join(PUBLIC, "assets", "vendor", "js-yaml-4.3.2.mjs"));
if (sha(yamlRuntime) !== "cea276c7e15f409a1adbe5d177aba7824398a474f7cf702bd57962c7d570636f") problems.push("vendored js-yaml runtime differs from pinned version");
for (const rel of [
  "index.html", "favicon.svg", "assets/fonts.googleapis.com/css2@@h1cfc6bbbd4cf",
  "admin-login/index.html", "auth/index.html", "login/index.html",
]) {
  if (!publicFiles.includes(rel)) problems.push(`missing expected public file: ${rel}`);
}
for (const [rel, hash] of Object.entries(expected)) {
  const body = await readFile(path.join(PUBLIC, rel)).catch(() => null);
  if (!body) problems.push(`missing required bundle: ${rel}`);
  else if (sha(body) !== hash) problems.push(`hash mismatch ${rel}: ${sha(body)} != ${hash}`);
}
for (const rel of publicFiles.filter((f) => /\.(html|css)$/.test(f))) {
  const text = await readFile(path.join(PUBLIC, rel), "utf8");
  if (/https?:\/\/fonts\.(googleapis|gstatic)\.com/i.test(text)) problems.push(`external font reference: ${rel}`);
}
for (const rel of ["api/auth/methods/index.html", "api/public/console-identifier/index.html"]) {
  if (!(await stat(path.join(PUBLIC, rel)).catch(() => null))) problems.push(`missing captured API record: ${rel}`);
}
for (const rel of ["source/parts", "readable/index-CSkK2mlg"]) {
  const root = path.join(SRC, rel);
  const manifest = JSON.parse(await readFile(path.join(root, "slices.json"), "utf8"));
  const bodies = [];
  for (const part of manifest.parts) {
    const body = await readFile(path.join(root, part.file));
    if (sha(body) !== part.sha256) problems.push(`source-part hash mismatch: ${rel}/${part.file}`);
    bodies.push(body);
  }
  const assembled = Buffer.concat(bodies);
  if (assembled.length !== manifest.chunkBytes || sha(assembled) !== manifest.chunkSha256) {
    problems.push(`source reassembly mismatch: ${rel}`);
  }
  if (rel === "source/parts") {
    const active = await readFile(path.join(PUBLIC, "assets/index-CSkK2mlg.js"));
    if (!active.equals(assembled)) problems.push("active JS does not equal readable-source reassembly");
  }
  console.log(`${rel}: ${manifest.parts.length} parts, ${assembled.length} bytes, ${sha(assembled)}`);
}
console.log(`public files: ${publicFiles.length}`);
console.log(`mirror non-bookkeeping files checked: ${hasMirror ? mirrorFiles.length : "not adjacent (self-contained verification)"}`);
console.log(`active JS / mirror CSS hashes: ${Object.entries(expected).map(([k, v]) => `${k}=${v}`).join(" ")}`);
if (problems.length) {
  for (const problem of problems) console.error(`FAIL ${problem}`);
  process.exit(1);
}
console.log("PASS - readable active source, archived minified slices, static assets, and local fonts verified");
