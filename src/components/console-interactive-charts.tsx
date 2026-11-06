import { useMemo, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { chartAxisMaximum, chartTickStep, compactChartNumber } from './chart-formatters.ts';

export interface PointSeries { label: string; color: string; points: number[] }
export interface InteractiveChartProps {
  series: PointSeries[];
  xLabels?: string[];
  width?: number;
  height?: number;
  formatX?(label: string): ReactNode;
  formatY?(value: number): ReactNode;
  formatValue?(value: number, label: string): ReactNode;
}
interface CompactSeries { label: string; color: string; values: number[] }
export function CompactStackedChart({ series, labels, width = 600, height = 160 }: { series: CompactSeries[]; labels: string[]; width?: number; height?: number }) {
  const length = labels.length;
  const totals = Array.from({ length }, (_, index) => series.reduce((sum, row) => sum + row.values[index]!, 0));
  const maximum = Math.max(...totals, 1);
  const barWidth = width / length - 2;
  const [hover, setHover] = useState<{ x: number; y: number; i: number } | null>(null);
  return <div className="relative">
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
      {labels.map((label, index) => {
        let bottom = height - 4;
        const bars = series.slice().reverse().map((row, rowIndex) => {
          const valueHeight = row.values[index]! / maximum * (height - 8);
          bottom -= valueHeight;
          return <rect key={rowIndex} x={index * (barWidth + 2)} y={bottom} width={barWidth} height={valueHeight} fill={row.color} />;
        });
        return <g key={index} onMouseMove={event => { const rect = event.currentTarget.ownerSVGElement!.getBoundingClientRect(); setHover({ x: event.clientX - rect.left, y: event.clientY - rect.top, i: index }); }} onMouseLeave={() => setHover(null)}>
          {bars}<rect x={index * (barWidth + 2)} y={0} width={barWidth + 2} height={height} fill="transparent" style={{ cursor: 'crosshair' }} />
        </g>;
      })}
    </svg>
    {hover && <div className="absolute bg-[var(--ink)] text-[var(--bg)] font-mono text-[10px] px-2 py-1.5 rounded pointer-events-none z-50 shadow-[var(--shadow-pop)]" style={{ left: hover.x, top: hover.y - 8, transform: 'translate(-50%,-100%)' }}>
      <div className="font-bold mb-1">{labels[hover.i]}</div>
      {series.map(row => <div key={row.label}><span className="inline-block w-2 h-2 rounded-full mr-1 align-middle" style={{ background: row.color }} />{row.label}{': '}<b>{row.values[hover.i]}</b></div>)}
      <div className="text-[var(--bg)]/60 mt-1">{'total: '}<b className="text-[var(--bg)]">{totals[hover.i]}</b></div>
    </div>}
    <div className="mt-1 font-mono text-[10px] text-muted-foreground">{series.map(row => <span key={row.label} className="mr-3 inline-flex items-center gap-1"><span className="inline-block w-2.5 h-2.5" style={{ background: row.color }} />{row.label}</span>)}</div>
  </div>;
}

const left = 44, right = 12, top = 12, bottom = 24;

export function StackedUsageChart({ series, xLabels, width = 800, height = 180, formatX, formatY, formatValue }: InteractiveChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const geometry = useMemo(() => {
    const length = series[0]?.points.length ?? 0;
    if (length === 0 || series.length === 0) return null;
    const totals = Array.from({ length }, (_, index) => series.reduce((sum, row) => sum + (row.points[index] ?? 0), 0));
    const maximum = chartAxisMaximum(Math.max(0, ...totals));
    const scale = maximum || 1;
    const innerWidth = width - left - right;
    const innerHeight = height - top - bottom;
    const slot = innerWidth / length;
    const barWidth = Math.max(1, slot * .68);
    const y = (value: number) => top + innerHeight - value / scale * innerHeight;
    const x = (index: number) => left + slot * index + slot / 2;
    const columns = Array.from({ length }, (_, index) => {
      let cumulative = 0;
      const segments = series.map(row => {
        const value = row.points[index] ?? 0;
        cumulative += value;
        return { label: row.label, color: row.color, v: value, y: y(cumulative), h: value / scale * innerHeight };
      });
      const center = x(index);
      return { i: index, x: center - barWidth / 2, barW: barWidth, center, segs: segments, total: totals[index]! };
    });
    const step = chartTickStep(scale);
    const yTicks: { v: number; y: number }[] = [];
    for (let value = 0; value <= maximum + 1e-9 && (yTicks.push({ v: value, y: y(value) }), !(yTicks.length > 8)); value += step);
    const xTicks: { idx: number; label: ReactNode; x: number }[] = [];
    const tickCount = Math.min(6, length);
    for (let index = 0; index < tickCount; index++) {
      const point = Math.round(index * (length - 1) / Math.max(1, tickCount - 1));
      const label = xLabels?.[point] ?? String(point);
      xTicks.push({ idx: point, label: formatX ? formatX(label) : label, x: x(point) });
    }
    return { columns, yTicks, xTicks, length, slot };
  }, [series, xLabels, width, height, formatX]);
  if (!geometry) return null;
  const { columns, yTicks, xTicks, length, slot } = geometry;
  const mouseMove = (event: MouseEvent<SVGSVGElement>) => {
    if (length === 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * width;
    const index = Math.floor((x - left) / slot);
    setHover(Math.max(0, Math.min(length - 1, index)));
  };
  const column = hover !== null ? columns[hover] : null;
  const hoverPercent = column ? column.center / width * 100 : 0;
  const alignRight = hoverPercent > 65;
  const rawLabel = hover !== null ? xLabels?.[hover] : null;
  const label = rawLabel != null ? formatX ? formatX(rawLabel) : rawLabel : null;
  return <div className="w-full h-full flex flex-col">
    <div className="relative w-full flex-1 min-h-0 overflow-hidden" style={{ minHeight: height }}>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block absolute inset-0 w-full h-full" onMouseMove={mouseMove} onMouseLeave={() => setHover(null)}>
        {yTicks.map(tick => <line key={tick.y} x1={left} x2={width - right} y1={tick.y} y2={tick.y} stroke="var(--chart-grid)" strokeWidth={.75} vectorEffect="non-scaling-stroke" />)}
        {column && <rect x={left + slot * column.i} y={top} width={slot} height={height - top - bottom} fill="var(--ink-3)" opacity={.08} pointerEvents="none" />}
        {columns.map(item => item.segs.map((segment, index) => segment.h > 0 ? <rect key={`${item.i}-${index}`} x={item.x} y={segment.y} width={item.barW} height={segment.h} fill={segment.color} /> : null))}
      </svg>
      {yTicks.map(tick => <div key={`yl-${tick.y}`} className="pointer-events-none absolute text-right tabular-nums" style={{ top: `${tick.y / height * 100}%`, left: 0, width: left - 6, transform: 'translateY(-50%)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--chart-label)', fontVariantNumeric: 'tabular-nums' }}>{formatY ? formatY(tick.v) : compactChartNumber(tick.v)}</div>)}
      {xTicks.map((tick, index) => {
        const isFirst = index === 0, isLast = index === xTicks.length - 1;
        const position: CSSProperties = isFirst ? { left: 0, transform: 'none', textAlign: 'left' } : isLast ? { right: 0, transform: 'none', textAlign: 'right' } : { left: `${tick.x / width * 100}%`, transform: 'translateX(-50%)', textAlign: 'center' };
        return <div key={`xl-${tick.idx}`} className="pointer-events-none absolute tabular-nums" style={{ ...position, bottom: 4, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--chart-label)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{tick.label}</div>;
      })}
      {column && <div className="pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[11px] shadow-[var(--shadow-pop)]" style={alignRight ? { right: `${100 - hoverPercent}%`, marginRight: 8 } : { left: `${hoverPercent}%`, marginLeft: 8 }}>
        {label && <div className="mb-1 text-[var(--ink-3)] font-mono">{label}</div>}
        <div className="space-y-0.5 font-mono tabular-nums">
          {column.segs.filter(segment => segment.v > 0).map(segment => <div key={segment.label} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1 text-[var(--ink-2)]"><span className="inline-block w-2.5 h-2.5" style={{ background: segment.color }} />{segment.label}</span>
            <span>{formatValue ? formatValue(segment.v, segment.label) : segment.v}</span>
          </div>)}
          {series.length > 1 && <div className="flex items-center justify-between gap-3 border-t border-[var(--rule)] mt-1 pt-1 text-[var(--ink-2)]"><span>合计</span><span>{formatValue ? formatValue(column.total, '合计') : column.total}</span></div>}
        </div>
      </div>}
    </div>
    {series.length > 1 && <div className="mt-2 font-mono text-[10px] text-[var(--ink-3)] flex flex-wrap gap-x-3 gap-y-1">{series.map(row => <span key={row.label} className="inline-flex items-center gap-1"><span className="inline-block w-2.5 h-2.5" style={{ background: row.color }} />{row.label}</span>)}</div>}
  </div>;
}

export function MultiLineChart({ series, xLabels, width = 800, height = 180, formatX, formatY, formatValue }: InteractiveChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const geometry = useMemo(() => {
    const allPoints = series.flatMap(row => row.points);
    const length = series[0]?.points.length ?? 0;
    if (length === 0 || allPoints.length === 0) return null;
    const maximum = Math.max(0, ...allPoints), minimum = Math.min(0, ...allPoints);
    const maxY = chartAxisMaximum(maximum), minY = minimum < 0 ? -chartAxisMaximum(-minimum) : 0;
    const range = maxY - minY || 1;
    const innerWidth = width - left - right, innerHeight = height - top - bottom;
    const slot = length > 1 ? innerWidth / (length - 1) : 0;
    const x = (index: number) => left + index * slot;
    const y = (value: number) => top + innerHeight - (value - minY) / range * innerHeight;
    const xs = Array.from({ length }, (_, index) => x(index));
    const paths = series.map(row => ({ label: row.label, color: row.color, d: row.points.map((value, index) => `${index === 0 ? 'M' : 'L'}${xs[index]!.toFixed(1)},${y(value).toFixed(1)}`).join(' '), dots: row.points.map((value, index) => ({ x: xs[index]!, y: y(value), v: value })) }));
    const step = chartTickStep(range);
    const yTicks: { v: number; y: number }[] = [];
    for (let value = minY; value <= maxY + 1e-9 && (yTicks.push({ v: value, y: top + innerHeight - (value - minY) / range * innerHeight }), !(yTicks.length > 8)); value += step);
    const xTicks: { idx: number; label: ReactNode; x: number }[] = [];
    if (length > 0) {
      const tickCount = Math.min(6, length);
      for (let index = 0; index < tickCount; index++) {
        const point = Math.round(index * (length - 1) / Math.max(1, tickCount - 1));
        const label = xLabels?.[point] ?? String(point);
        xTicks.push({ idx: point, label: formatX ? formatX(label) : label, x: xs[point]! });
      }
    }
    return { paths, yTicks, xTicks, xs, length, maxY, minY };
  }, [series, xLabels, width, height, formatX]);
  if (!geometry) return null;
  const { paths, yTicks, xTicks, xs, length } = geometry;
  const mouseMove = (event: MouseEvent<SVGSVGElement>) => {
    if (length === 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * width;
    let closest = 0, distance = Infinity;
    for (let index = 0; index < xs.length; index++) { const next = Math.abs(x - xs[index]!); if (next < distance) { distance = next; closest = index; } }
    setHover(closest);
  };
  const hoveredX = hover !== null ? xs[hover]! : 0;
  const hoverPercent = hoveredX / width * 100, alignRight = hoverPercent > 65;
  const rawLabel = hover !== null ? xLabels?.[hover] : null;
  const label = rawLabel != null ? formatX ? formatX(rawLabel) : rawLabel : null;
  const percent = (value: number, total: number) => `${value / total * 100}%`;
  return <div className="w-full h-full flex flex-col">
    <div className="relative w-full flex-1 min-h-0 overflow-hidden" style={{ minHeight: height }}>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block absolute inset-0 w-full h-full" onMouseMove={mouseMove} onMouseLeave={() => setHover(null)}>
        {yTicks.map(tick => <line key={tick.y} x1={left} x2={width - right} y1={tick.y} y2={tick.y} stroke="var(--chart-grid)" strokeWidth={.75} vectorEffect="non-scaling-stroke" />)}
        {paths.map(path => <path key={path.label} d={path.d} stroke={path.color} strokeWidth={1.5} fill="none" vectorEffect="non-scaling-stroke" />)}
        {hover !== null && paths.map(path => { const dot = path.dots[hover]!; return <circle key={`dot-${path.label}`} cx={dot.x} cy={dot.y} r={2.5} fill={path.color} vectorEffect="non-scaling-stroke" />; })}
        {hover !== null && <line x1={hoveredX} x2={hoveredX} y1={top} y2={height - bottom} stroke="var(--ink-3)" strokeWidth={.75} strokeDasharray="2 2" pointerEvents="none" vectorEffect="non-scaling-stroke" />}
      </svg>
      {yTicks.map(tick => <div key={`yl-${tick.y}`} className="pointer-events-none absolute text-right tabular-nums" style={{ top: `${tick.y / height * 100}%`, left: 0, width: left - 6, transform: 'translateY(-50%)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--chart-label)', fontVariantNumeric: 'tabular-nums' }}>{formatY ? formatY(tick.v) : compactChartNumber(tick.v)}</div>)}
      {xTicks.map((tick, index) => {
        const isFirst = index === 0, isLast = index === xTicks.length - 1;
        const position: CSSProperties = isFirst ? { left: 0, transform: 'none', textAlign: 'left' } : isLast ? { right: 0, transform: 'none', textAlign: 'right' } : { left: percent(tick.x, width), transform: 'translateX(-50%)', textAlign: 'center' };
        return <div key={`xl-${tick.idx}`} className="pointer-events-none absolute tabular-nums" style={{ ...position, bottom: 4, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--chart-label)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{tick.label}</div>;
      })}
      {hover !== null && <div className="pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[11px] shadow-[var(--shadow-pop)]" style={alignRight ? { right: `${100 - hoverPercent}%`, marginRight: 8 } : { left: `${hoverPercent}%`, marginLeft: 8 }}>
        {label && <div className="mb-1 text-[var(--ink-3)] font-mono">{label}</div>}
        <div className="space-y-0.5 font-mono tabular-nums">{paths.map(path => {
          const value = path.dots[hover]!.v;
          return <div key={path.label} className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1 text-[var(--ink-2)]"><span className="inline-block w-3 h-[2px]" style={{ background: path.color }} />{path.label}</span><span>{formatValue ? formatValue(value, path.label) : value}</span></div>;
        })}</div>
      </div>}
    </div>
    <div className="mt-2 font-mono text-[10px] text-[var(--ink-3)] flex flex-wrap gap-x-3 gap-y-1">{series.map(row => <span key={row.label} className="inline-flex items-center gap-1"><span className="inline-block w-3 h-[2px]" style={{ background: row.color }} />{row.label}</span>)}</div>
  </div>;
}
