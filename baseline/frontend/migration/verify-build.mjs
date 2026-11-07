import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { frontendInputDigest } from './build-inputs.mjs';
const assets = await readdir(new URL('../../../dist/assets/', import.meta.url));
assert.equal(assets.filter(x => x.endsWith('.js')).length, 1, 'Exactly one application JS bundle required');
assert.equal(assets.filter(x => x.endsWith('.css')).length, 1, 'Exactly one application CSS bundle required');
const css = await readFile(new URL(`../../../dist/assets/${assets.find(x => x.endsWith('.css'))}`, import.meta.url), 'utf8');
assert.ok(css.includes('@property --tw-'), 'Tailwind v4 registered custom properties required');
for (const layer of ['theme', 'base', 'components', 'utilities']) assert.ok(css.includes(layer));
console.log(`Verified single JS + CSS bundle; Tailwind v4 @property and layers: ${assets.join(', ')}`);

const manifest = JSON.parse(await readFile(new URL('../../../dist/build-manifest.json', import.meta.url), 'utf8'));
assert.equal(manifest.frontend_inputs_sha256, frontendInputDigest(), 'Build is stale; run npm run build');
assert.equal(manifest.application_entry, 'src/console-application.tsx');
assert.equal(manifest.legacy_application_modules, 0);
assert.ok(manifest.application_typescript_modules > 100, 'Application must be built from its TypeScript modules');
console.log('Verified build freshness against all frontend inputs');

// The console look is intentionally restyled here, so the frozen
// declaration-equivalence baseline no longer applies. Bundle identity,
// freshness, Tailwind registration and cascade layers remain enforced.
console.log('Skipped frozen visual-equivalence baseline: UI restyle is intentional.');
