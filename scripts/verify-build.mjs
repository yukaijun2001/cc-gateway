import { readdir, readFile, stat } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { frontendInputDigest } from './build-inputs.mjs';
const assets = await readdir(new URL('../dist/assets/', import.meta.url));
const scripts = assets.filter(x => x.endsWith('.js'));
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const entries = scripts.filter(x => html.includes(`type="module" crossorigin src="/assets/${x}"`));
// Code splitting is intentional (console pages and heavy libraries load on demand),
// but there must be exactly one entry script and it must stay small.
assert.equal(entries.length, 1, 'Exactly one entry script must be referenced by index.html');
const { size: entryBytes } = await stat(new URL(`../dist/assets/${entries[0]}`, import.meta.url));
assert.ok(entryBytes < 1_200_000, `Entry chunk unexpectedly large (${entryBytes} bytes); console pages must stay lazily loaded`);
assert.equal(assets.filter(x => x.endsWith('.css')).length, 1, 'Exactly one application CSS bundle required');
const css = await readFile(new URL(`../dist/assets/${assets.find(x => x.endsWith('.css'))}`, import.meta.url), 'utf8');
assert.ok(css.includes('@property --tw-'), 'Tailwind v4 registered custom properties required');
for (const layer of ['theme', 'base', 'components', 'utilities']) assert.ok(css.includes(layer));
console.log(`Verified entry script (${entries[0]}, ${Math.round(entryBytes / 1024)}KB) + ${scripts.length - 1} lazy chunks + one CSS bundle; Tailwind v4 @property and layers`);

const manifest = JSON.parse(await readFile(new URL('../dist/build-manifest.json', import.meta.url), 'utf8'));
assert.equal(manifest.frontend_inputs_sha256, frontendInputDigest(), 'Build is stale; run npm run build');
assert.equal(manifest.application_entry, 'src/console-application.tsx');
assert.equal(manifest.legacy_application_modules, 0);
assert.ok(manifest.application_typescript_modules > 100, 'Application must be built from its TypeScript modules');
console.log('Verified build freshness against all frontend inputs');
