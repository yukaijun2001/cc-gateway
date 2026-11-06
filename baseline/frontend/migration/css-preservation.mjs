import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile, optimize } from '@tailwindcss/node';
import { build, resolveConfig } from 'vite';
import assert from 'node:assert/strict';

// Both parsers are existing, locked dependencies of the approved Vite/Tailwind
// toolchain. No additional application/runtime dependency is introduced.
const require = createRequire(import.meta.url);
const postcss = require('postcss');
const sourceRoot = new URL('../../../src/', import.meta.url).pathname;
export const baselineCss = () => readFileSync(new URL('../public/assets/index-BLD2d4ik.css', import.meta.url), 'utf8');
const read = path => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

export function orderedStyleTree(css) {
  function node(value) {
    if (value.type === 'comment') return null;
    if (value.type === 'decl') return ['declaration', value.prop, value.value.trim(), Boolean(value.important)];
    const children = value.nodes?.map(node).filter(Boolean);
    if (value.type === 'root') return children;
    if (value.type === 'rule') return ['rule', value.selector, children];
    return ['at-rule', value.name, value.params, children ?? null];
  }
  return node(postcss.parse(css));
}

function optimizeToStableForm(css) {
  // The optimizer merges rule fragments and adds/removes vendor aliases. A
  // second pass normalizes both the frozen baseline and regenerated source,
  // rather than comparing formatting or minifier decisions as visual changes.
  return optimize(optimize(css, { minify: true }).code.toString(), { minify: true }).code.toString();
}

export function declarationMap(css) {
  const result = new Map();
  const normalize = value => value.trim().replace(/\s*,\s*/g, ',').replace(/(?<![\w.-])0px(?![\w-])/g, '0');
  function visit(node, scope = []) {
    if (node.type === 'comment') return;
    if (node.type === 'decl') {
      result.set(`${scope.join('|')}|${node.prop}`, `${normalize(node.value)}${node.important ? '!important' : ''}`);
      return;
    }
    if (!node.nodes) return;
    const heading = node.type === 'root' ? '' : node.type === 'rule'
      ? normalize(node.selector) : `@${node.name} ${normalize(node.params)}`;
    for (const child of node.nodes) visit(child, heading ? [...scope, heading] : scope);
  }
  visit(postcss.parse(optimizeToStableForm(css)));
  // Redundant aliases are equivalent only when the exact same selector,
  // at-rule scope, value and importance also contain the standard property.
  // Never discard independent prefixed rules, supports or fallback values.
  for (const [key, value] of result) {
    const standard = key.replace(/\|-(?:webkit|moz|ms)-(?=[\w-]+$)/, '|');
    if (standard !== key && result.get(standard) === value) result.delete(key);
  }
  return new Map([...result].sort(([a], [b]) => a.localeCompare(b)));
}

export async function compileStyleSource(css, { baseline = false } = {}) {
  const compiler = await compile(css, { base: baseline ? new URL('../../../', import.meta.url).pathname : sourceRoot, onDependency() {} });
  if (!baseline) assert.equal(compiler.root, 'none', 'CSS must not auto-scan unrelated recovered source');
  return compiler.build([]);
}

export async function minifyStyleForVite(css) {
  // The frozen CSS must pass through Vite's actual final CSS processor, not
  // only Tailwind's optimizer. The lockfile currently contains two Lightning
  // CSS versions, which serialize extreme lengths differently. Use the real
  // in-memory build rather than special-casing or ignoring those declarations.
  const root = new URL('../../../', import.meta.url).pathname;
  const config = await resolveConfig({ root }, 'build');
  const result = await build({
    root, configFile: false, logLevel: 'silent', publicDir: false,
    css: { lightningcss: config.css.lightningcss },
    plugins: [{
      name: 'css-preservation-proof',
      resolveId(id) { if (id.startsWith('virtual:css-preservation.')) return `\0${id}`; },
      load(id) {
        if (id === '\0virtual:css-preservation.css') return css;
        if (id === '\0virtual:css-preservation.js') return 'import "virtual:css-preservation.css";';
      },
    }],
    build: {
      write: false, cssCodeSplit: false,
      cssMinify: config.build.cssMinify, cssTarget: config.build.cssTarget,
      rolldownOptions: { input: 'virtual:css-preservation.js' },
    },
  });
  const styles = result.output.filter(item => item.type === 'asset' && item.fileName.endsWith('.css'));
  assert.equal(styles.length, 1, 'Vite CSS proof must produce exactly one stylesheet');
  return styles[0].source.toString();
}

export async function verifyCssPreservation(actualCss) {
  const generated = actualCss ?? await compileStyleSource(read('src/index.css'));
  // Compile the immutable original through the same pinned processor. The
  // baseline is evidence only; production imports the new source files.
  // The only authorized visual extension is the user's contrast adjustment.
  // Compile that exact source with the frozen baseline, rather than loosening
  // declaration comparison for any other original selector or property.
  const baseline = await compileStyleSource('@import "tailwindcss" source(none) reference;\n@import "./baseline/frontend/public/assets/index-BLD2d4ik.css";\n@import "./src/styles/contrast.css";', { baseline: true });
  const oldMap = declarationMap(actualCss === undefined ? baseline : await minifyStyleForVite(baseline));
  const newMap = declarationMap(generated);
  assert.deepEqual(newMap, oldMap, 'CSS-first build changed a selector, condition, property, value or importance');
  const ast = postcss.parse(generated);
  const seen = [];
  ast.walkAtRules('layer', rule => {
    for (const name of rule.params.split(',').map(part => part.trim())) if (name && !seen.includes(name)) seen.push(name);
  });
  assert.deepEqual(seen, ['properties', 'theme', 'base', 'components', 'utilities'], 'Cascade layer precedence changed');
  let properties = 0;
  ast.walkAtRules('property', () => properties++);
  assert.equal(properties, 58, 'Registered custom properties changed');
  return { declarations: oldMap.size, registered_properties: properties, layers: seen };
}
