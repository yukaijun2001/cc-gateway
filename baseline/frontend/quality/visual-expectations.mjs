// Narrow, test-only projections of explicitly requested visual changes.
// Frozen capture files and their hashes stay untouched. Geometry, data,
// callbacks, permissions and unrelated semantic status colors are not filtered.
const palette = ['model', 'blue', 'green', 'amber', 'purple', 'red'];
export function projectPalette(source) {
  return source.replace('["var(--accent)", "var(--info)", "var(--ok)", "var(--warn)", "var(--ink-2)", "var(--err)"]',
    JSON.stringify(palette.map(color => `var(--chart-${color})`)).replaceAll(',', ', '));
}
export function projectSeries(source) {
  const names = { ok: 'green', info: 'blue', warn: 'amber', err: 'red', 'ink-3': 'label' };
  return source.replace(/color: "var\(--(ok|info|warn|err|ink-3)\)"/g, (_all, color) => `color: "var(--chart-${names[color]})"`);
}
export function projectAxes(source) {
  return source.replace(/stroke: "var\(--rule-2\)",\s*strokeWidth: \.5/g, 'stroke: "var(--chart-grid)", strokeWidth: .75')
    .replaceAll('color: "var(--ink-3)"', 'color: "var(--chart-label)"');
}
