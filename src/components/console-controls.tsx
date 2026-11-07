import type { ComponentProps, CSSProperties, Key, ReactNode } from 'react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface SegmentedOption<T extends Key> { value: T; label: ReactNode }
export interface SegmentedControlProps<T extends Key> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange(value: T): void;
  className?: string;
}
export function SegmentedControl<T extends Key>({ options, value, onChange, className = '' }: SegmentedControlProps<T>) {
  return <div className={`inline-flex gap-0.5 rounded-[12px] bg-[var(--secondary)] p-[3px] ${className}`}>
    {options.map((option, index) => <button
      key={option.value}
      type="button"
      aria-pressed={value === option.value}
      onClick={() => onChange(option.value)}
      className={`h-7 px-3 rounded-[9px] text-[12px] font-medium transition-colors ${value === option.value ? 'bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-elev)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}`}
    >{option.label}</button>)}
  </div>;
}

export interface FieldLabelProps { label?: ReactNode; hint?: ReactNode; children?: ReactNode; className?: string }
export function FieldLabel({ label, hint, children, className = '' }: FieldLabelProps) {
  return <div className={`flex flex-col gap-1 ${className}`}>
    <span className="text-[11px] font-medium text-[var(--muted-foreground)]">{label}</span>
    {children}
    {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
  </div>;
}

export function ConsoleInput(props: ComponentProps<'input'>) {
  return <input {...props} className={`h-9 w-full rounded-[10px] border border-[var(--input)] bg-[var(--card)] px-3 text-[13px] text-[var(--foreground)] transition-[border-color,box-shadow] placeholder:text-[var(--color-gray-4)] hover:border-[var(--ring)] focus:border-[var(--foreground)] focus:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_10%,transparent)] ${props.className ?? ''}`} />;
}

export function ConsoleSelect({ className, ...props }: ComponentProps<'select'>) {
  return <div className="relative inline-block w-full">
    <select {...props} className={`h-9 w-full appearance-none rounded-[10px] border border-[var(--input)] bg-[var(--card)] px-3 pr-8 text-[13px] text-[var(--foreground)] transition-[border-color,box-shadow] hover:border-[var(--ring)] focus:border-[var(--foreground)] focus:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_10%,transparent)] ${className ?? ''}`} />
    <svg aria-hidden={true} viewBox="0 0 10 6" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 text-[var(--ink-2)]">
      <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>;
}

export interface ChildrenClassProps { children?: ReactNode; className?: string }
export function ConsoleToolbar({ children, className = '' }: ChildrenClassProps) {
  return <div className={`flex flex-wrap items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-3 shadow-[var(--shadow-card)] ${className}`}>{children}</div>;
}

const badgeClasses: Record<string, string> = {
  ok: 'bg-[var(--ok-weak)] text-[var(--ok)]',
  warn: 'bg-[var(--warn-weak)] text-[var(--warn)]',
  err: 'bg-[var(--err-weak)] text-[var(--err)]',
  info: 'bg-[var(--info-weak)] text-[var(--info)]',
  mute: 'bg-[var(--mute-bg)] text-[var(--ink-2)]',
  accent: 'bg-[var(--accent-weak)] text-[var(--accent)]',
};
export interface ConsoleBadgeProps { tone?: string; children?: ReactNode }
export function ConsoleBadge({ tone = 'mute', children }: ConsoleBadgeProps) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-[2px] text-[11px] font-medium ${badgeClasses[tone] ?? badgeClasses.mute}`}>{children}</span>;
}

export function ConsoleSmallTag({ children, className = '' }: ChildrenClassProps) {
  return <span className={`inline-flex items-center rounded-[8px] bg-[var(--secondary)] px-1.5 py-[1px] text-[11px] text-[var(--muted-foreground)] ${className}`}>{children}</span>;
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
}
export function ConsoleTable<Row extends ConsoleTableRow>({ rows, columns, onRowClick, emptyLabel = 'No rows.', density = 'default' }: ConsoleTableProps<Row>) {
  if (rows.length === 0) return <div className="p-6 text-center text-[var(--ink-3)] text-[12px]">{emptyLabel}</div>;
  if (rows.length > 200) return <VirtualConsoleTable rows={rows} columns={columns} onRowClick={onRowClick} density={density} />;
  const padding = density === 'comfortable' ? 'px-3 py-3.5' : 'px-3 py-2';
  return <div className="w-full overflow-x-auto">
    <table className="w-full border-separate border-spacing-0 text-[12.5px]">
      <thead><tr>
        {columns.map(column => <th key={column.key} className={`whitespace-nowrap border-b border-[var(--border)] bg-[var(--secondary)] px-3 py-2 text-left text-[11px] font-medium text-[var(--muted-foreground)] ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody>{rows.map((row, index) => <tr
        key={row.id ?? index}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={`border-b border-[var(--rule)] ${onRowClick ? 'cursor-pointer hover:bg-[var(--rule-2)]' : ''}`}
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
  const padding = density === 'comfortable' ? 'px-3 py-3.5' : 'px-3 py-2';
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
    <table className="w-full border-collapse text-[12px]" aria-rowcount={rows.length + 1}>
      <thead style={{ position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 1 }}><tr className="border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]">
        {columns.map(column => <th key={column.key} className={`px-3 py-2 whitespace-nowrap ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody ref={body}>
        {spacer(offsets[first]!, 'before')}
        {rows.slice(first, last).map((row, localIndex) => <tr key={row.id ?? first + localIndex} data-row-index={first + localIndex} aria-rowindex={first + localIndex + 2} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`border-b border-[var(--rule)] ${onRowClick ? 'cursor-pointer hover:bg-[var(--rule-2)]' : ''}`}>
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
  const gridClasses: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' };
  return <div className={`grid gap-2.5 ${gridClasses[cols]}`}>
    {items.map((item, index) => <div key={index} className="bg-[var(--surface)] border border-[var(--rule)] p-3.5">
      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]">{item.label}</div>
      <div className={`font-serif text-[28px] leading-tight mt-1 tabular-nums ${item.tone === 'ok' ? 'text-[var(--ok)]' : item.tone === 'warn' ? 'text-[var(--warn)]' : item.tone === 'err' ? 'text-[var(--err)]' : ''}`}>{item.value}</div>
      {item.sub && <div className="text-[11px] text-[var(--ink-3)] mt-0.5">{item.sub}</div>}
    </div>)}
  </div>;
}
