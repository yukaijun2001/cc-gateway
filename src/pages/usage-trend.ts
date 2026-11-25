// Shared by 总览 and 用量: stable per-model colours and a zero-filled stacked trend.
export const modelPalette = ['var(--chart-model)', 'var(--chart-blue)', 'var(--chart-green)', 'var(--chart-amber)', 'var(--chart-purple)', 'var(--chart-red)'];
export const otherModelColor = 'var(--ink-3)';
export const otherModelLabel = '其他';
export const maxModelSeries = 6;

function preferredSlot(model: string) {
  const name = model.toLowerCase();
  if (name.includes('opus')) return 0;
  if (name.includes('sonnet')) return 1;
  if (name.includes('haiku')) return 2;
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return 3 + hash % (modelPalette.length - 3);
}

/** A model keeps the same colour on every page and in every window; collisions probe to the next free slot. */
export function assignModelColors(models: Iterable<string>) {
  const colors = new Map<string, string>();
  const taken = new Set<number>();
  for (const model of [...new Set(models)].sort()) {
    let slot = preferredSlot(model);
    for (let step = 0; step < modelPalette.length && taken.has(slot); step += 1) slot = (slot + 1) % modelPalette.length;
    taken.add(slot);
    colors.set(model, modelPalette[slot]!);
  }
  return colors;
}

export interface TrendRow { bucket: string; model: string; value: number }

/** Top models by total, the rest folded into "其他"; every axis bucket gets a point (zero when empty). */
export function buildStackedTrend(rows: TrendRow[], axis: string[], limit = maxModelSeries) {
  const xAxis = [...new Set([...axis, ...rows.map(row => row.bucket)])].sort();
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(row.model, (totals.get(row.model) ?? 0) + row.value);
  const ranked = [...totals.keys()].sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0) || (a < b ? -1 : 1));
  const overflow = ranked.length > limit;
  const kept = overflow ? ranked.slice(0, limit - 1) : ranked;
  const colors = assignModelColors(kept);
  const index = new Map(xAxis.map((bucket, position) => [bucket, position]));
  const series = kept.map(model => ({ label: model, color: colors.get(model)!, points: xAxis.map(() => 0) }));
  const byModel = new Map(series.map(item => [item.label, item]));
  const other = overflow ? { label: otherModelLabel, color: otherModelColor, points: xAxis.map(() => 0) } : null;
  for (const row of rows) {
    const target = byModel.get(row.model) ?? other;
    const position = index.get(row.bucket);
    if (target && position !== undefined) target.points[position]! += row.value;
  }
  return { xAxis, series: other ? [...series, other] : series };
}
