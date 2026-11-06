import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PreservedFit } from '../../../src/terminal/fit.ts';
import { replaceTerminal } from '../migration/console-library-seams.mjs';

const part = name => readFileSync(new URL(`../source/parts/${name}`, import.meta.url), 'utf8');
const original = part('194-cY.js');
const fitSource = original.slice(original.indexOf('var uY = 2,'), original.indexOf('var rF ='));

function fixture({ width = '800px', height = '400px', cellWidth = 8, cellHeight = 16,
  scrollback = 5000, rulerWidth, padding = ['4px', '4px', '6px', '6px'], cols = 1, rows = 1 } = {}) {
  const parentElement = {};
  const element = { parentElement };
  const calls = [];
  const terminal = {
    element, cols, rows,
    options: { scrollback, overviewRuler: rulerWidth === undefined ? undefined : { width: rulerWidth } },
    _core: { _renderService: { dimensions: { css: { cell: { width: cellWidth, height: cellHeight } } }, clear() { calls.push('clear'); } } },
    resize(newCols, newRows) { calls.push(['resize', newCols, newRows]); this.cols = newCols; this.rows = newRows; },
  };
  const window = { getComputedStyle(target) { return { getPropertyValue(name) {
    if (target === parentElement) return { width, height }[name] ?? '';
    return { 'padding-top': padding[0], 'padding-bottom': padding[1], 'padding-right': padding[2], 'padding-left': padding[3] }[name] ?? '';
  } }; } };
  return { terminal, calls, window };
}

test('native fit preserves dimensions, minimums, scrollbar and no-op behavior', () => {
  const cases = [
    {}, { scrollback: 0 }, { rulerWidth: 20 }, { rulerWidth: 0 },
    { width: '1px', height: '1px' }, { width: '-1px', height: '-1px' },
    { cellWidth: 0 }, { cellHeight: 0 }, { width: 'auto' },
    { cols: 96, rows: 24 }, { padding: ['0px', '0px', '0px', '0px'] },
    { width: '800.9px', height: '400.7px', cellWidth: 8.4, cellHeight: 16.5 },
  ];
  const previousWindow = globalThis.window;
  try {
    for (const options of cases) {
      const oldFixture = fixture(options), newFixture = fixture(options);
      const context = vm.createContext({ window: oldFixture.window });
      vm.runInContext(fitSource + '\nthis.Addon = hY;', context);
      const oldFit = new context.Addon();
      const newFit = new PreservedFit();
      assert.equal(newFit.proposeDimensions(), undefined);
      newFit.fit();
      oldFit.activate(oldFixture.terminal);
      newFit.activate(newFixture.terminal);
      globalThis.window = newFixture.window;
      const oldDimensions = oldFit.proposeDimensions();
      assert.deepEqual(newFit.proposeDimensions(), oldDimensions === undefined ? undefined : { ...oldDimensions }, JSON.stringify(options));
      oldFit.fit(); newFit.fit(); oldFit.fit(); newFit.fit();
      assert.deepEqual(newFixture.calls, oldFixture.calls, JSON.stringify(options));
      oldFit.dispose(); newFit.dispose();
      assert.equal(newFit.proposeDimensions(), undefined, 'dispose releases the terminal reference');
      const callsBefore = newFixture.calls.length; newFit.fit(); assert.equal(newFixture.calls.length, callsBefore);
      newFit.dispose(); assert.equal(newFit.proposeDimensions(), undefined);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('native fit preserves missing DOM and unmeasured-terminal behavior', () => {
  const fit = new PreservedFit();
  fit.activate({});
  assert.equal(fit.proposeDimensions(), undefined);
  fit.activate({ element: {} });
  assert.equal(fit.proposeDimensions(), undefined);
});

test('terminal package seam keeps all business UI, WebSocket and session source byte-for-byte', () => {
  const manifest = JSON.parse(readFileSync(new URL('../source/parts/slices.json', import.meta.url), 'utf8'));
  const captured = manifest.parts.map(({ file }) => part(file)).join('');
  const replaced = replaceTerminal(captured);
  const start = captured.indexOf('var uY = 2,');
  const end = captured.indexOf('const bZ = {');
  const importEnd = replaced.indexOf("import { PreservedFit as hY } from '/src/terminal/fit.ts';\n")
    + "import { PreservedFit as hY } from '/src/terminal/fit.ts';\n".length;
  assert.equal(replaced.slice(importEnd), captured.slice(0, start) + captured.slice(end));
  assert.ok(replaced.includes(part('245-CZ.js')));
  assert.ok(!replaced.includes('var uY = 2,'));
  assert.match(replaced, /import \{ Terminal as yZ \} from '@xterm\/xterm'/);
  assert.throws(() => replaceTerminal('unrecognized source'), /boundaries changed/);
});
