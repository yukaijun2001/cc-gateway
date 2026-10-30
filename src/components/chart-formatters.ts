/** These rounding thresholds are the existing chart contract. */
export function chartAxisMaximum(value: number): number {
  if (value <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  const scaled = value / power;
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * power;
}

export function chartTickStep(value: number): number {
  if (value <= 0) return 1;
  const fifth = value / 5;
  const power = Math.pow(10, Math.floor(Math.log10(fifth)));
  const scaled = fifth / power;
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : scaled <= 7.5 ? 7.5 : 10) * power;
}

export function compactChartNumber(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 1e6) return `${(Math.round(value / 1e6 * 10) / 10).toString().replace(/\.0$/, '')}M`;
  if (magnitude >= 1e3) return `${(Math.round(value / 1e3 * 10) / 10).toString().replace(/\.0$/, '')}k`;
  return String(Math.round(value));
}
