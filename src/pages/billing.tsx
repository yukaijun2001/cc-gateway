import { Fragment, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { personalResources } from '../api/extended-resources.ts';
import { ConsoleBadge, ConsoleTable } from '../components/console-controls.tsx';
import type { ConsoleColumn } from '../components/console-controls.tsx';
import type { BillingPayment, BillingResponse } from './billing/billing-types.ts';
import { WalletSummary } from './billing/wallet.tsx';
import { BillingMetric, BillingSection, DailyBillingChart } from './billing/billing-components.tsx';
import { billingDate, billingMoney, billingTimestamp, isQuotaPlan, paymentStatusLabel, paymentTone, planTypeLabel, subscriptionStatusLabel, subscriptionTone } from './billing/billing-formatters.ts';
import { DataPanelSkeleton, LoadError } from '../components/skeleton.tsx';

export function BillingPage() {
  const [billing, setBilling] = useState<BillingResponse | null>(null);
  const [error, setError] = useState<ReactNode>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setBilling(await personalResources.listBilling()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : '账单加载失败'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  if (!billing) return <div className="max-w-[1280px] mx-auto space-y-6"><header><h1 className="text-[26px] font-semibold tracking-tight text-[var(--ink)]">账单</h1><p className="text-[14px] text-[var(--mute)] mt-1">额度 · 订阅 · 充值流水</p></header>{error ? <LoadError message={error} onRetry={() => void load()} retrying={loading} /> : <DataPanelSkeleton label="加载账单" cards={3} chartHeight={220} columns={5} />}</div>;
  const active = billing.activeSubscriptions ?? (billing.activeSubscription ? [billing.activeSubscription] : []);
  const { balance } = billing;
  const daily = billing.dailyUsage ?? [];
  const spend = daily.reduce((sum, row) => sum + (row.spend_usd ?? 0), 0);
  const topups = daily.reduce((sum, row) => sum + (row.topup_cny ?? 0), 0);
  const average = spend / 30;
  const maxDailySpend = daily.reduce((maximum, row) => Math.max(maximum, row.spend_usd ?? 0), 0);
  const columns: ConsoleColumn<BillingPayment>[] = [
    { key: 'created_at', header: '时间', render: row => <span className="tabular-nums whitespace-nowrap text-[var(--ink-2)]">{billingTimestamp(row.paid_at ?? row.created_at)}</span> },
    { key: 'out_trade_no', header: '订单号', render: row => <span className="text-[12.5px] text-[var(--ink-2)]">{row.out_trade_no || '-'}</span> },
    { key: 'amount', header: '金额', className: 'text-right', render: row => <span className={`tabular-nums font-medium ${row.amount > 0 && row.status === 'paid' ? 'text-[var(--ok)]' : 'text-[var(--ink)]'}`}>{billingMoney(row.amount, balance.currency)}</span> },
    { key: 'status', header: '状态', className: 'text-center', render: row => <ConsoleBadge tone={paymentTone(row.status)}>{paymentStatusLabel(row.status)}</ConsoleBadge> },
    { key: 'trade_no', header: '交易号', render: row => <span className="text-[12.5px] text-[var(--ink-3)]">{row.trade_no || '-'}</span> },
  ];
  return <div className="max-w-[1280px] mx-auto space-y-8">
    <header><h1 className="text-[26px] font-semibold tracking-tight text-[var(--ink)]">账单</h1><p className="text-[14px] text-[var(--mute)] mt-1">额度 · 订阅 · 充值流水</p></header>
    {error && <LoadError message={error} onRetry={() => void load()} retrying={loading} compact />}
    <WalletSummary wallet={billing.wallet} />
    <BillingSection title="最近 30 天">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6"><BillingMetric label="30 天消耗" value={`$ ${spend.toFixed(2)}`} emphasize hint="按 USD 记账（基于模型调用成本）" /><BillingMetric label="30 天充值" value={`¥ ${topups.toFixed(2)}`} hint="已支付订单金额合计" /><BillingMetric label="日均消耗" value={`$ ${average.toFixed(2)}`} hint="30 天总消耗 ÷ 30" /></div>
      {daily.length === 0 ? <div className="mt-6 text-[13px] text-[var(--mute)]">暂无消费记录。</div> : <div className="mt-6"><DailyBillingChart daily={daily} maxDailySpend={maxDailySpend} currency={balance.currency} /><div className="mt-2 flex justify-between text-[12px] text-[var(--ink-3)]"><span>{daily[0]?.day}</span><span>{daily[daily.length - 1]?.day}</span></div><div className="mt-2 flex items-center gap-4 text-[12.5px] text-[var(--mute)]"><span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[var(--accent)]" />{' 每日消耗 (USD)'}</span><span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[var(--info)]" />{' 当日充值'}</span></div></div>}
    </BillingSection>
    <section><h2 className="text-[14px] font-medium mb-4 text-[var(--ink)]">账户记录</h2>{billing.subscriptionHistory.length === 0 ? <div className="text-[14px] text-[var(--mute)]">暂无记录。</div> : <ul className="relative border-l border-[var(--rule)] pl-5 space-y-5">{billing.subscriptionHistory.map((row, index) => {
      const current = active.some(subscription => subscription.id === row.id), quota = isQuotaPlan(row.plan_type), merged = row.status === 'merged', last = index === billing.subscriptionHistory.length - 1;
      return <li key={row.id} className="relative">
        <span className="absolute -left-[27px] top-[5px] w-[11px] h-[11px] rounded-full border-2 border-[var(--surface)]" style={{ background: current ? 'var(--accent)' : merged ? 'var(--info)' : 'var(--ink-3)' }} />
        <div className="flex flex-wrap items-center gap-2 text-[14px]"><span className="font-medium text-[var(--ink)]">{row.plan_name}</span><ConsoleBadge tone={quota ? 'info' : 'accent'}>{planTypeLabel(row.plan_type)}</ConsoleBadge><ConsoleBadge tone={subscriptionTone(row.status)}>{subscriptionStatusLabel(row.status)}</ConsoleBadge>{current && <ConsoleBadge tone="ok">当前</ConsoleBadge>}{last && !merged && <span className="text-[12.5px] text-[var(--mute)]">{quota ? '首次发放' : '首次订阅'}</span>}</div>
        <div className="mt-1 text-[13px] text-[var(--ink-3)] tabular-nums">{billingDate(row.starts_at ?? row.created_at)}{!merged && (quota ? row.expires_at ? ` · 失效 ${billingDate(row.expires_at)}` : '' : ` → ${row.expires_at ? billingDate(row.expires_at) : '无到期'}`)}<span className="mx-2 text-[var(--rule)]">|</span><span>{'金额 '}{billingMoney(row.price, row.currency)}</span>{merged ? <Fragment><span className="mx-2 text-[var(--rule)]">|</span><span className="text-[var(--info)]">{billingMoney(row.price, row.currency)}{' 已并入当前额度'}</span></Fragment> : <Fragment><span className="mx-2 text-[var(--rule)]">|</span><span>{quota ? '余额' : '订阅余额'}{' '}{billingMoney(row.balance ?? 0, row.currency)}</span></Fragment>}</div>
      </li>;
    })}</ul>}</section>
    <section><h2 className="text-[14px] font-medium mb-4 text-[var(--ink)]">充值流水</h2><div className="rounded-[10px] border border-[var(--rule)] bg-[var(--surface)] overflow-hidden"><ConsoleTable rows={billing.payments} columns={columns} emptyLabel="暂无充值记录。" /></div></section>
  </div>;
}
