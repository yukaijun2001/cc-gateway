/**
 * Content-addressed access to the concatenative source parts.
 *
 * The decomposition is REGENERATED every time the mirror moves to a new build
 * (618 parts for the 2026-10-17 chunk, 280 for the 2026-10-09 one), so part
 * FILE NAMES are build-local coordinates — never stable test fixtures. Tests
 * therefore locate a part by a literal the code itself contains, which is
 * evidence (the shipped text), not a guessed name.
 *
 *   const { partWith, partFileWith, loadAll } = await import('./parts.mjs')
 *   const src = await partWith('setup_token')          // unique part text
 *   const {file, text} = await partFileWith(/value: "openai"/)
 *
 * Resolution is unique-or-throw: two parts containing the same literal means
 * the signature is not evidence of one region, and the caller must narrow it.
 */
import { readdir, readFile } from 'node:fs/promises';

const DIR = new URL('../../source/parts/', import.meta.url);

let cache = null;

export async function loadAll() {
  if (cache) return cache;
  const names = (await readdir(DIR)).filter((n) => /^\d{3}-.+\.js$/.test(n)).sort();
  cache = await Promise.all(names.map(async (file) => ({ file, text: await readFile(new URL(file, DIR), 'utf8') })));
  return cache;
}

function matches(text, pattern) {
  return typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
}

/** Every part whose text contains `pattern` (string = literal, RegExp = test). */
export async function partsWith(pattern) {
  return (await loadAll()).filter((p) => matches(p.text, pattern));
}

/**
 * The ONE part containing `pattern`. Throws with the candidate list when the
 * signature is absent (build moved) or ambiguous (signature too weak).
 */
export async function partFileWith(pattern) {
  const hits = await partsWith(pattern);
  const label = typeof pattern === 'string' ? JSON.stringify(pattern) : String(pattern);
  if (hits.length === 1) return hits[0];
  if (!hits.length) throw Error(`no source part contains ${label}; the shipped build no longer has this signature`);
  throw Error(
    `${hits.length} source parts contain ${label} (${hits.map((h) => h.file).join(', ')}); ` +
      'narrow the signature to exactly one region',
  );
}

/** Text of that one part. */
export async function partWith(pattern) {
  return (await partFileWith(pattern)).text;
}

/** Concatenation of the requested parts, in manifest order, as one program text. */
export async function partsText(patterns) {
  const names = new Set();
  for (const pattern of patterns) names.add((await partFileWith(pattern)).file);
  return (await loadAll())
    .filter((p) => names.has(p.file))
    .map((p) => p.text)
    .join('');
}
