import type { ComponentProps, CSSProperties, Key, ReactNode } from 'react';

export interface SegmentedOption<T extends Key> { value: T; label: ReactNode }
export interface SegmentedControlProps<T extends Key> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange(value: T): void;
  className?: string;
}
export function SegmentedControl<T extends Key>({ options, value, onChange, className = '' }: SegmentedControlProps<T>) {
  return <div className={`inline-flex border border-[var(--rule)] rounded-[3px] overflow-hidden font-mono text-[11px] ${className}`}>
    {options.map((option, index) => <button
      key={option.value}
      type="button"
      aria-pressed={value === option.value}
      onClick={() => onChange(option.value)}
      className={`px-3 py-1 transition-colors ${value === option.value ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)]'} ${index < options.length - 1 ? 'border-r border-[var(--rule)]' : ''}`}
    >{option.label}</button>)}
  </div>;
}

export interface FieldLabelProps { label?: ReactNode; hint?: ReactNode; children?: ReactNode; className?: string }
export function FieldLabel({ label, hint, children, className = '' }: FieldLabelProps) {
  return <div className={`flex flex-col gap-1 ${className}`}>
    <span className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">{label}</span>
    {children}
    {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
  </div>;
}

export function ConsoleInput(props: ComponentProps<'input'>) {
  return <input {...props} className={`border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow ${props.className ?? ''}`} />;
}

export function ConsoleSelect({ className, ...props }: ComponentProps<'select'>) {
  return <div className="relative inline-block w-full">
    <select {...props} className={`appearance-none w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 pr-7 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow ${className ?? ''}`} />
    <svg aria-hidden={true} viewBox="0 0 10 6" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 text-[var(--ink-2)]">
      <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>;
}

export interface ChildrenClassProps { children?: ReactNode; className?: string }
export function ConsoleToolbar({ children, className = '' }: ChildrenClassProps) {
  return <div className={`flex flex-wrap gap-2 items-center p-2.5 bg-[var(--surface)] border border-[var(--rule)] rounded ${className}`}>{children}</div>;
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
  return <span className={`inline-block whitespace-nowrap px-2 py-[2px] rounded text-[10px] uppercase tracking-wider font-mono ${badgeClasses[tone]}`}>{children}</span>;
}

export function ConsoleSmallTag({ children, className = '' }: ChildrenClassProps) {
  return <span className={`inline-block px-1.5 py-[1px] rounded-[3px] text-[10px] font-mono bg-[var(--mute-bg)] text-[var(--ink-2)] ${className}`}>{children}</span>;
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
  const padding = density === 'comfortable' ? 'px-3 py-3.5' : 'px-3 py-2';
  return <div className="w-full overflow-x-auto">
    <table className="w-full border-collapse text-[12px]">
      <thead><tr className="border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]">
        {columns.map(column => <th key={column.key} className={`px-3 py-2 whitespace-nowrap ${column.className ?? ''}`} style={column.style}>{column.header}</th>)}
      </tr></thead>
      <tbody>{rows.map((row, index) => <tr
        key={row.id ?? index}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={`border-b border-[var(--rule)] ${onRowClick ? 'cursor-pointer hover:bg-[var(--rule-2)]' : ''}`}
      >{columns.map(column => <td key={column.key} className={`${padding} ${column.className ?? ''}`}>{column.render(row)}</td>)}</tr>)}</tbody>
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
