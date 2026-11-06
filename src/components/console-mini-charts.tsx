export interface MiniChartProps { points: readonly number[]; width?: number; height?: number; color?: string }

export function MiniLineChart({ points, width = 600, height = 100, color = 'var(--ink)' }: MiniChartProps) {
  if (points.length < 2) return null;
  const maximum = Math.max(...points);
  const minimum = Math.min(...points);
  const range = maximum - minimum || 1;
  const step = width / (points.length - 1);
  const path = points.map((value, index) => `${index === 0 ? 'M' : 'L'}${(index * step).toFixed(1)},${(height - (value - minimum) / range * (height - 10) - 4).toFixed(1)}`).join(' ');
  return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
    {[0, .25, .5, .75, 1].map(fraction => <line key={fraction} x1={0} x2={width} y1={fraction * height} y2={fraction * height} stroke="var(--chart-grid)" strokeWidth={.75} />)}
    <path d={path} stroke={color} strokeWidth={1.5} fill="none" />
  </svg>;
}

export function MiniBarChart({ points, width = 600, height = 100, color = 'var(--ink)' }: MiniChartProps) {
  const maximum = Math.max(...points, 1);
  const barWidth = width / points.length - 2;
  return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
    {points.map((value, index) => <rect key={index} x={index * (barWidth + 2)} y={height - value / maximum * (height - 4)} width={barWidth} height={value / maximum * (height - 4)} fill={color} />)}
  </svg>;
}
