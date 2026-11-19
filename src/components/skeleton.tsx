import type { CSSProperties, ReactNode } from 'react';
import { ConsoleButton } from './console-buttons.tsx';

/*
 * Loading placeholders that mirror the real layout so content replaces them in
 * place (no layout shift), plus the error block that replaces a skeleton when a
 * request fails. Rule of thumb: put `SkeletonText` inside an element that has
 * the real text classes — the bar is an inline box, so the line keeps exactly
 * the height the real text will have.
 */

/** A bar the height of the surrounding text line. The outer span keeps a real
 * line box even when it is a flex item, so the row height matches the text. */
export function SkeletonText({ width = '6em', className = '' }: { width?: string | number; className?: string }) {
  return <span aria-hidden="true" className="max-w-full"><span className={`cg-skeleton inline-block h-[0.8em] align-[-0.08em] max-w-full ${className}`} style={{ width }} /></span>;
}

/** A block placeholder with explicit size (avatars, bars, charts). */
export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={`cg-skeleton block ${className}`} style={style} />;
}

/** Marks a placeholder region for assistive tech; the visual bars stay aria-hidden. */
export function SkeletonRegion({ label = '加载中', className = '', children }: { label?: string; className?: string; children?: ReactNode }) {
  return <div role="status" aria-busy="true" aria-live="polite" className={className}>
    <span className="sr-only">{label}</span>
    {children}
  </div>;
}

/** Inline error with retry, used where a skeleton was showing and the request failed. */
export function LoadError({ title = '加载失败', message, onRetry, retrying = false, className = '', compact = false }: { title?: ReactNode; message?: ReactNode; onRetry?: () => void; retrying?: boolean; className?: string; compact?: boolean }) {
  return <div role="alert" className={`flex ${compact ? 'items-center gap-3 px-3 py-2' : 'flex-col items-center justify-center gap-3 px-6 py-10 text-center'} rounded-2xl border border-[color-mix(in_oklab,var(--err)_22%,transparent)] bg-[var(--err-weak)] ${className}`}>
    <div className={compact ? 'min-w-0 flex-1 text-[13px]' : 'space-y-1'}>
      <div className={`${compact ? 'inline' : 'block text-[14px]'} font-medium text-[var(--err)]`}>{title}</div>
      {message && <div className={`${compact ? 'inline ml-2' : 'block'} text-[13px] text-[var(--ink-2)] break-words`}>{message}</div>}
    </div>
    {onRetry && <ConsoleButton type="button" size="sm" variant="default" disabled={retrying} onClick={onRetry}>{retrying ? '重试中…' : '重试'}</ConsoleButton>}
  </div>;
}

/** Skeleton for a `<tbody>` with the real `<thead>` kept by the caller. */
export function SkeletonTableRows({ columns, rows = 8, cellClassName = 'px-4 py-3', widths, rowHeight }: { columns: number; rows?: number; cellClassName?: string; widths?: readonly (string | number)[]; rowHeight?: number }) {
  return <>{Array.from({ length: rows }, (_, row) => <tr key={row} aria-hidden="true" className="border-b border-[var(--rule)] last:border-b-0" style={rowHeight ? { height: rowHeight } : undefined}>
    {Array.from({ length: columns }, (_, column) => <td key={column} className={cellClassName}>
      <SkeletonText width={widths?.[column] ?? `${55 + ((row * 7 + column * 13) % 40)}%`} />
    </td>)}
  </tr>)}</>;
}

/** A chart-sized placeholder: faint axis lines and a few rising columns. */
export function ChartSkeleton({ height, className = '' }: { height: number; className?: string }) {
  const bars = [38, 52, 44, 66, 58, 72, 61, 80, 69, 74, 63, 85];
  return <div aria-hidden="true" className={`relative flex items-end gap-[3%] px-2 pb-6 pt-3 ${className}`} style={{ height }}>
    {bars.map((value, index) => <span key={index} className="cg-skeleton flex-1 rounded-[5px]" style={{ height: `${value}%`, opacity: .55 + (index % 3) * .12 }} />)}
    <span className="absolute inset-x-2 bottom-6 h-px bg-[var(--rule)]" />
  </div>;
}

export function SkeletonMetricGrid({ labels, cols = 4 }: { labels: readonly string[]; cols?: number }) {
  const grid = cols === 1 ? 'grid-cols-1' : cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : cols === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4';
  return <div className={`grid gap-3 ${grid}`}>
    {labels.map((label, index) => <div key={`${label}-${index}`} className="min-w-0 rounded-2xl border border-[var(--rule)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-xs)]">
      <div className="text-[13px] text-[var(--ink-3)]">{label || <SkeletonText width="4em" />}</div>
      <div className="mt-1 text-[24px] leading-tight"><SkeletonText width="3.5em" /></div>
    </div>)}
  </div>;
}

export function SkeletonForm({ fields = 6, columns = 2 }: { fields?: number; columns?: number }) {
  return <div aria-hidden="true" className={`grid gap-4 ${columns > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
    {Array.from({ length: fields }, (_, index) => <div key={index} className="space-y-2">
      <div className="text-[12.5px]"><SkeletonText width={`${4 + index % 4}em`} /></div>
      <Skeleton className="h-9 w-full rounded-[9px]" />
    </div>)}
  </div>;
}

export function DataPanelSkeleton({ label = '正在加载数据', className = '', cards = 0, columns = 4, rows = 6, chartHeight = 0, formFields = 0 }: {
  label?: string; className?: string; cards?: number; columns?: number; rows?: number; chartHeight?: number; formFields?: number;
}) {
  return <SkeletonRegion label={label} className={`space-y-4 ${className}`}>
    {cards > 0 && <SkeletonMetricGrid labels={Array.from({ length: cards }, () => '')} cols={Math.min(cards, 4)} />}
    {formFields > 0 && <div className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-4"><SkeletonForm fields={formFields} /></div>}
    {chartHeight > 0 && <div className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-4"><ChartSkeleton height={chartHeight} /></div>}
    {rows > 0 && <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--surface)]">
      <div className="grid gap-4 border-b border-[var(--rule)] bg-[var(--surface-2)] px-4 py-2.5 text-[12.5px]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }, (_, column) => <SkeletonText key={column} width="70%" />)}
      </div>
      {Array.from({ length: rows }, (_, row) => <div key={row} className="grid gap-4 border-b border-[var(--rule)] px-4 py-3 text-[13.5px] last:border-b-0" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }, (_, column) => <SkeletonText key={column} width={`${55 + (row * 7 + column * 13) % 40}%`} />)}
      </div>)}
    </div>}
  </SkeletonRegion>;
}
