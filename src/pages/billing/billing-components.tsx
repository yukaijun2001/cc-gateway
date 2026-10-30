import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { DailyBillingUsage } from './billing-types.ts';
import { billingMoney } from './billing-formatters.ts';

export function BillingSection({ title, children }: { title?: ReactNode; children?: ReactNode }) { return <section className="p-5 rounded-[6px] border border-[var(--rule)] bg-[var(--surface)]"><h2 className="text-[14px] font-medium mb-4 text-[var(--ink)]">{title}</h2>{children}</section>; }
export function BillingMetric({ label, value, hint, emphasize }: { label?: ReactNode; value?: ReactNode; hint?: ReactNode; emphasize?: boolean }) {
  return <div><div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-3)]">{label}</div><div className={`mt-1 tabular-nums ${emphasize ? 'text-[20px] font-medium text-[var(--ink)]' : 'text-[14px] text-[var(--ink-2)]'}`}>{value}</div>{hint && <div className="mt-1 text-[11px] text-[var(--mute)]">{hint}</div>}</div>;
}
export function DailyBillingChart({ daily, maxDailySpend, currency }: { daily: DailyBillingUsage[]; maxDailySpend: number; currency: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const container = useRef<HTMLDivElement | null>(null);
  const row = hover !== null ? daily[hover] : null;
  return <div className="relative" ref={container}>
    <div className="flex items-end gap-[2px] h-[80px]" onMouseLeave={() => setHover(null)}>{daily.map((day, index) => {
      const height = maxDailySpend > 0 ? Math.max(2, Math.round(day.spend_usd / maxDailySpend * 76)) : 2;
      const topup = day.topup_cny > 0, selected = hover === index;
      return <div key={day.day} onMouseEnter={() => setHover(index)} className="flex-1 flex flex-col justify-end items-center gap-[2px] cursor-crosshair group">
        {topup && <div className="w-[60%] rounded-sm" style={{ height: '4px', background: selected ? 'var(--ink)' : 'var(--info)' }} />}
        <div className={`w-full rounded-t-sm transition-colors ${day.spend_usd > 0 ? selected ? 'bg-[var(--ink)]' : 'bg-[var(--accent)]' : 'bg-[var(--rule)]'}`} style={{ height: `${height}px` }} />
      </div>;
    })}</div>
    {row && container.current && <div className="pointer-events-none absolute -top-2 z-10 min-w-[160px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[11px] shadow-[var(--shadow-pop)]" style={{ left: `${(hover! + .5) / daily.length * 100}%`, transform: `translate(${hover! / daily.length > .65 ? '-100%' : '0'}, -100%)` }}>
      <div className="mb-1 text-[var(--ink-3)] font-mono tabular-nums">{row.day}</div>
      <div className="space-y-0.5 font-mono tabular-nums"><div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1 text-[var(--ink-2)]"><span className="inline-block w-2 h-2 rounded-sm" style={{ background: 'var(--accent)' }} />消耗</span><span>{'$ '}{row.spend_usd.toFixed(4)}</span></div><div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1 text-[var(--ink-2)]"><span className="inline-block w-2 h-2 rounded-sm" style={{ background: 'var(--info)' }} />充值</span><span>{billingMoney(row.topup_cny, currency)}</span></div></div>
    </div>}
  </div>;
}
