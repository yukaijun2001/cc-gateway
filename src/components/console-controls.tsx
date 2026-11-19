import type { ComponentProps, CSSProperties, Key, ReactNode } from 'react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LoadError, SkeletonRegion, SkeletonTableRows } from './skeleton.tsx';

export interface SegmentedOption<T extends Key> { value: T; label: ReactNode }
export interface SegmentedControlProps<T extends Key> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange(value: T): void;
  className?: string;
}
export function SegmentedControl<T extends Key>({ options, value, onChange, className = '' }: SegmentedControlProps<T>) {
  return <div className={`flex flex-wrap gap-0.5 p-[3px] bg-[var(--muted)] border border-[var(--rule)] rounded-[11px] text-[13px] ${className}`}>
    {options.map(option => <button
      key={option.value}
      type="button"
      aria-pressed={value === option.value}
      onClick={() => onChange(option.value)}
      className={`h-7 px-3 rounded-[8px] whitespace-nowrap transition-colors ${value === option.value ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-[var(--shadow-sm)]' : 'text-[var(--ink-3)] font-medium hover:text-[var(--ink)]'}`}
    >{option.label}</button>)}
  </div>;
}

export interface FieldLabelProps { label?: ReactNode; hint?: ReactNode; children?: ReactNode; className?: string }
export function FieldLabel({ label, hint, children, className = '' }: FieldLabelProps) {
  return <div className={`flex flex-col gap-1.5 ${className}`}>
    <span className="text-[13px] font-medium text-[var(--ink)]">{label}</span>
    {children}
    {hint && <span className="text-[12px] text-[var(--ink-3)]">{hint}</span>}
  </div>;
}

export function ConsoleInput(props: ComponentProps<'input'>) {
  return <input {...props} className={`h-9 border border-[var(--input)] bg-[var(--surface)] px-3 text-[13.5px] text-[var(--ink)] rounded-[10px] shadow-[var(--shadow-xs)] placeholder:text-[var(--ink-3)] hover:border-[var(--ink-3)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:opacity-55 disabled:bg-[var(--muted)] transition-[border-color,box-shadow] ${props.className ?? ''}`} />;
}

export function ConsoleSelect({ className, ...props }: ComponentProps<'select'>) {
  return <div className="relative inline-block w-full">
    <select {...props} className={`appearance-none w-full h-9 border border-[var(--input)] bg-[var(--surface)] pl-3 pr-8 text-[13.5px] text-[var(--ink)] rounded-[10px] shadow-[var(--shadow-xs)] cursor-pointer hover:border-[var(--ink-3)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] disabled:opacity-55 disabled:cursor-not-allowed transition-[border-color,box-shadow] ${className ?? ''}`} />
    <svg aria-hidden={true} viewBox="0 0 10 6" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-2.5 h-1.5 text-[var(--ink-3)]">
      <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>;
}

export interface ChildrenClassProps { children?: ReactNode; className?: string }
export function ConsoleToolbar({ children, className = '' }: ChildrenClassProps) {
  return <div className={`flex flex-wrap gap-2.5 items-center p-3 bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)] ${className}`}>{children}</div>;
}

const badgeClasses: Record<string, string> = {
  ok: 'bg-[var(--ok-weak)] text-[var(--ok)] border-[color-mix(in_oklab,var(--ok)_18%,transparent)]',
  warn: 'bg-[var(--warn-weak)] text-[var(--warn)] border-[color-mix(in_oklab,var(--warn)_18%,transparent)]',
  err: 'bg-[var(--err-weak)] text-[var(--err)] border-[color-mix(in_oklab,var(--err)_18%,transparent)]',
  info: 'bg-[var(--info-weak)] text-[var(--info)] border-[color-mix(in_oklab,var(--info)_18%,transparent)]',
  mute: 'bg-[var(--mute-bg)] text-[var(--ink-2)] border-[var(--rule)]',
  accent: 'bg-[var(--accent-weak)] text-[var(--accent)] border-[color-mix(in_oklab,var(--accent)_18%,transparent)]',
};
export interface ConsoleBadgeProps { tone?: string; children?: ReactNode }
export function ConsoleBadge({ tone = 'mute', children }: ConsoleBadgeProps) {
  return <span className={`inline-flex items-center h-6 whitespace-nowrap px-2.5 rounded-full border text-[12px] font-semibold ${badgeClasses[tone] ?? badgeClasses.mute}`}>{children}</span>;
}

export function ConsoleSmallTag({ children, className = '' }: ChildrenClassProps) {
  return <span className={`inline-flex items-center h-[22px] px-2 rounded-[7px] border border-[var(--rule)] text-[12px] font-medium bg-[var(--mute-bg)] text-[var(--ink-2)] ${className}`}>{children}</span>;
}

export interface ConsoleTableRow { id?: Key | null }
export interface ConsoleColumn<Row> {
  key: Key;
  header?: ReactNode;
  className?: string | null;
  style?: CSSProperties;
  render(row: Row): ReactNode;
}
export interface ConsoleTableProps<Row extends ConsoleTableRow> {
  rows: readonly Row[];
  columns: readonly ConsoleColumn<Row>[];
  onRowClick?(row: Row): void;
  emptyLabel?: ReactNode;
  density?: string;
  /** First load: real headers over skeleton rows. Ignored once rows exist (refreshes keep the old rows). */
  loading?: boolean;
  skeletonRows?: number;
  /** Height of a loaded row when cells wrap to several lines, so the skeleton reserves the same space. */
  skeletonRowHeight?: number;
  /** Failure with nothing to show: error and retry replace the skeleton. */
  error?: ReactNode;
  onRetry?(): void;
}
export function ConsoleTable<Row extends ConsoleTableRow>({ rows, columns, onRowClick, emptyLabel = 'No rows.', density = 'default', loading = false, skeletonRows = 8, skeletonRowHeight, error, onRetry }: ConsoleTableProps<Row>) {
  if (rows.length === 0 && loading) return <SkeletonRegion label="正在加载表格" className="w-full overflow-x-auto">
    <table className="w-full border-collapse text-[13.5px]">
      <thead><tr className="border-b border-[var(--rule)] bg-[var(--surface-2)] text-left text-[12.5px] font-medium text-[var(--ink-3)]">
        {columns.map(column => <th key={column.key} className={`px-4 py-2.5 whitespace-nowrap ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody><SkeletonTableRows columns={columns.length} rows={skeletonRows} rowHeight={skeletonRowHeight} cellClassName={density === 'comfortable' ? 'px-4 py-4' : 'px-4 py-3'} /></tbody>
    </table>
  </SkeletonRegion>;
  if (rows.length === 0 && error) return <LoadError className="m-3" message={error} onRetry={onRetry} />;
  if (rows.length === 0) return <div className="p-8 text-center text-[var(--ink-3)] text-[13.5px]">{emptyLabel}</div>;
  if (rows.length > 200) return <VirtualConsoleTable rows={rows} columns={columns} onRowClick={onRowClick} density={density} />;
  const padding = density === 'comfortable' ? 'px-4 py-4' : 'px-4 py-3';
  return <div className="w-full overflow-x-auto">
    <table className="w-full border-collapse text-[13.5px]">
      <thead><tr className="border-b border-[var(--rule)] bg-[var(--surface-2)] text-left text-[12.5px] font-medium text-[var(--ink-3)]">
        {columns.map(column => <th key={column.key} className={`px-4 py-2.5 whitespace-nowrap ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody>{rows.map((row, index) => <tr
        key={row.id ?? index}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={`border-b border-[var(--rule)] last:border-b-0 transition-colors hover:bg-[var(--surface-2)] ${onRowClick ? 'cursor-pointer' : ''}`}
      >{columns.map(column => <td key={column.key} className={`${padding} ${column.className ?? ''}`}>{column.render(row)}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

/** Variable-height windowing keeps wrapped cells and row actions intact. Small
 * paginated tables retain their original markup and natural document height. */
function VirtualConsoleTable<Row extends ConsoleTableRow>({ rows, columns, onRowClick, density }: ConsoleTableProps<Row>) {
  const container = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const heights = useRef(new Map<Key, number>());
  const [revision, setRevision] = useState(0);
  const [viewport, setViewport] = useState({ top: 0, height: 640 });
  const frame = useRef(0);
  const padding = density === 'comfortable' ? 'px-4 py-4' : 'px-4 py-3';
  const offsets = useMemo(() => {
    const values = [0];
    for (let index = 0; index < rows.length; index++) values.push(values[index]! + (heights.current.get(rows[index]!.id ?? index) ?? 48));
    return values;
  }, [rows, revision]);
  const find = (position: number) => {
    let low = 0, high = rows.length;
    while (low < high) { const middle = (low + high) >>> 1; if (offsets[middle + 1]! < position) low = middle + 1; else high = middle; }
    return low;
  };
  const first = Math.max(0, find(Math.max(0, viewport.top - 40)) - 6);
  const last = Math.min(rows.length, find(viewport.top + viewport.height) + 7);
  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setViewport({ top: element.scrollTop, height: element.clientHeight }));
    };
    element.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element); measure();
    return () => { element.removeEventListener('scroll', measure); observer.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);
  useLayoutEffect(() => {
    let update = 0;
    const observer = new ResizeObserver(entries => {
      let changed = false;
      for (const entry of entries) {
        const index = Number((entry.target as HTMLElement).dataset.rowIndex);
        const row = rows[index];
        if (!row) continue;
        const height = Math.ceil(entry.target.getBoundingClientRect().height);
        const key = row.id ?? index;
        if (height > 0 && heights.current.get(key) !== height) { heights.current.set(key, height); changed = true; }
      }
      if (changed) { cancelAnimationFrame(update); update = requestAnimationFrame(() => setRevision(value => value + 1)); }
    });
    body.current?.querySelectorAll('tr[data-row-index]').forEach(row => observer.observe(row));
    return () => { observer.disconnect(); cancelAnimationFrame(update); };
  }, [first, last, rows, columns]);
  useLayoutEffect(() => {
    const keys = new Set(rows.map((row, index) => row.id ?? index));
    for (const key of heights.current.keys()) if (!keys.has(key)) heights.current.delete(key);
    if (container.current && container.current.scrollTop > offsets[rows.length]!) container.current.scrollTop = 0;
  }, [rows, offsets]);
  const spacer = (height: number, key: string) => height > 0 ? <tr key={key} aria-hidden="true"><td colSpan={columns.length} style={{ height, padding: 0, border: 0 }} /></tr> : null;
  return <div ref={container} className="w-full overflow-x-auto" style={{ maxHeight: 'min(70vh, 720px)', overflowY: 'auto', overflowAnchor: 'none' }} tabIndex={0} aria-label="可滚动数据表">
    <table className="w-full border-collapse text-[13.5px]" aria-rowcount={rows.length + 1}>
      <thead style={{ position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 1 }}><tr className="border-b border-[var(--rule)] bg-[var(--surface-2)] text-left text-[12.5px] font-medium text-[var(--ink-3)]">
        {columns.map(column => <th key={column.key} className={`px-4 py-2.5 whitespace-nowrap ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody ref={body}>
        {spacer(offsets[first]!, 'before')}
        {rows.slice(first, last).map((row, localIndex) => <tr key={row.id ?? first + localIndex} data-row-index={first + localIndex} aria-rowindex={first + localIndex + 2} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`border-b border-[var(--rule)] last:border-b-0 transition-colors hover:bg-[var(--surface-2)] ${onRowClick ? 'cursor-pointer' : ''}`}>
          {columns.map(column => <td key={column.key} className={`${padding} ${column.className ?? ''}`}>{column.render(row)}</td>)}
        </tr>)}
        {spacer(offsets[rows.length]! - offsets[last]!, 'after')}
      </tbody>
    </table>
  </div>;
}

export interface MetricGridItem { label?: ReactNode; value?: ReactNode; tone?: string; sub?: ReactNode }
export interface MetricGridProps { items: readonly MetricGridItem[]; cols?: number }
export function MetricGrid({ items, cols = 4 }: MetricGridProps) {
  // Narrow screens fall back to two columns; an odd last card spans the row instead of sitting alone.
  const gridClasses: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 sm:grid-cols-3 max-sm:[&>:last-child:nth-child(odd)]:col-span-2',
    4: 'grid-cols-2 md:grid-cols-4',
    5: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5 max-md:[&>:last-child:nth-child(odd)]:col-span-2',
  };
  return <div className={`grid gap-3 ${gridClasses[cols]}`}>
    {items.map((item, index) => <div key={index} className="min-w-0 bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)] px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="text-[13.5px] text-[var(--ink-2)]">{item.label}</div>
      <div className={`text-[24px] sm:text-[28px] font-semibold tracking-tight leading-tight mt-1 tabular-nums break-words ${item.tone === 'ok' ? 'text-[var(--ok)]' : item.tone === 'warn' ? 'text-[var(--warn)]' : item.tone === 'err' ? 'text-[var(--err)]' : ''}`}>{item.value}</div>
      {item.sub && <div className="text-[12.5px] text-[var(--ink-3)] mt-1">{item.sub}</div>}
    </div>)}
  </div>;
}
