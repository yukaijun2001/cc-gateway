import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { baselineCss, orderedStyleTree, verifyCssPreservation, compileStyleSource, minifyStyleForVite } from '../migration/css-preservation.mjs';
const read = file => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const baseline = orderedStyleTree(baselineCss());
const layer = name => baseline.find(node => node[0] === 'at-rule' && node[1] === 'layer' && node[2] === name);

test('CSS-first source actively imports pinned Tailwind and defines the complete existing theme', () => {
  const entry = read('src/index.css');
  assert.match(entry, /@import "tailwindcss" source\(none\);/);
  assert(!entry.includes('@reference'));
  assert(!entry.includes('public/assets'));
  const theme = orderedStyleTree(read('src/styles/theme.css')).find(node => node[1] === 'theme' && node[2] === 'static');
  assert.equal(theme[3][0][1], '--*');
  assert.deepEqual(theme[3].slice(1), layer('theme')[3][0][2]);
  assert.equal(createHash('sha256').update(baselineCss()).digest('hex'), '3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c');
});

test('all original utility rules, property registrations, console and terminal styles retain their order and values', () => {
  assert.deepEqual(orderedStyleTree(read('src/styles/utilities.css')), [layer('utilities')]);
  assert.equal(layer('utilities')[3].length, 804);
  assert.deepEqual(orderedStyleTree(read('src/styles/properties.css')), [layer('properties'), ...baseline.filter(node => node[1] === 'property')]);
  assert.deepEqual(orderedStyleTree(read('src/styles/console.css')), baseline.filter(node => !['layer', 'property', 'keyframes'].includes(node[1])));
  const bases = orderedStyleTree(read('src/styles/base.css'));
  assert.deepEqual(bases.at(-1)[3], layer('base')[3].slice(48), 'five application base rules changed');
  assert.equal(bases.at(-1)[3].length, 5);
});

test('real Tailwind 4.2.2 CSS-first output is declaration-equivalent to the original processed stylesheet', async () => {
  const result = await verifyCssPreservation();
  assert(result.declarations > 1700);
  assert.equal(result.registered_properties, 58);
});

test('actual Vite final CSS processor preserves declarations and the proof rejects a visual change', async () => {
  const generated = await minifyStyleForVite(await compileStyleSource(read('src/index.css')));
  const result = await verifyCssPreservation(generated);
  assert(result.declarations > 1700);
  await assert.rejects(verifyCssPreservation(`${generated}\n@layer utilities{.css-proof-unexpected{color:red}}`), /CSS-first build changed/);
});
