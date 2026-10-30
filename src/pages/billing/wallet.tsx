import { Fragment } from 'react';
import type { ReactNode } from 'react';
import type { PoolBalance, QuotaBalance, Wallet, WalletWindow } from './billing-types.ts';
import { expiryDays, walletDate, walletMoney, walletWindows, windowResetLabel } from './wallet-formatters.ts';

export function WalletLabel({ children }: { children?: ReactNode }) { return <div className="text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]">{children}</div>; }
export function WalletBadge({ tone, children }: { tone: string; children?: ReactNode }) {
  const colors: Record<string, string> = { ok: 'var(--ok)', mute: 'var(--ink-3)', warn: 'var(--warn)', err: 'var(--err)', accent: 'var(--accent)' };
  const color = colors[tone];
  return <span className="inline-flex items-center px-1.5 py-[1px] text-[10px] font-mono uppercase tracking-[0.08em] border rounded-sm" style={{ color, borderColor: color }}>{children}</span>;
}
export interface WalletSummaryProps { wallet: Wallet; onRecharge?(): void; onSubscribe?(): void; compact?: boolean }
export function WalletSummary({ wallet, onRecharge, onSubscribe, compact = false }: WalletSummaryProps) {
  const { pool, quota } = wallet;
  const remaining = pool ? expiryDays(pool.expires_at) : null;
  const expired = !!(pool && remaining !== null && remaining < 0);
  const expiringSoon = !!(pool && remaining !== null && remaining >= 0 && remaining <= 3);
  const usable = !!pool && !expired && (pool.usable ?? true);
  const source = usable ? 'pool' : quota ? 'quota' : 'none';
  const empty = !pool && !quota;
  const padding = compact ? 'p-4' : 'p-5';
  return empty ? <div className={`border border-[var(--rule)] bg-[var(--surface)] rounded ${padding}`}>
    <div className="flex items-center justify-between flex-wrap gap-3"><div><div className="font-serif text-[20px] text-[var(--ink)]">尚未开通任何套餐</div><div className="text-[12px] text-[var(--ink-3)] mt-1">订阅共享账号或充值个人余额后即可使用</div></div><button type="button" onClick={onSubscribe} className="px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm">去购买 →</button></div>
  </div> : <div className={`border border-[var(--rule)] bg-[var(--surface)] rounded ${padding}`}>
    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:gap-5 items-stretch"><PoolWallet pool={pool} poolUsable={usable} poolExpired={expired} poolExpiringSoon={expiringSoon} compact={compact} onSubscribe={onSubscribe} /><WalletFallbackArrow compact={compact} /><QuotaWallet quota={quota} highlight={source === 'quota'} compact={compact} onRecharge={onRecharge} /></div>
    {!compact && <WalletSource currentSource={source} pool={pool} quota={quota} />}
  </div>;
}
export interface PoolWalletProps { pool: PoolBalance | null; poolUsable: boolean; poolExpired: boolean; poolExpiringSoon: boolean; compact?: boolean; onSubscribe?(): void }
export function PoolWallet({ pool, poolUsable, poolExpired, poolExpiringSoon, compact, onSubscribe }: PoolWalletProps) {
  if (!pool) return <div className="border border-dashed border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]"><WalletLabel>订阅 · pool</WalletLabel><div className="flex-1 flex flex-col justify-center"><div className="font-serif text-[22px] text-[var(--ink-3)] leading-tight">未订阅</div><div className="text-[12px] text-[var(--ink-3)] mt-2 leading-relaxed">订阅共享账号可获得 4 窗口固定额度, 优先于 quota 扣费</div></div><button type="button" onClick={onSubscribe} className="self-start px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm">订阅 →</button></div>;
  const caps = pool.caps;
  const windows = caps ? Object.entries(caps).filter((entry): entry is [string, WalletWindow] => entry[1] !== null) : [];
  const exhausted = windows.find(([, value]) => value.used >= value.limit);
  return <div className="border border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]" style={{ background: poolUsable ? 'transparent' : 'var(--rule-2)' }}>
    <div className="flex items-center justify-between gap-2"><WalletLabel>订阅 · pool</WalletLabel><div className="flex items-center gap-1.5">{poolUsable ? <WalletBadge tone="ok">使用中</WalletBadge> : <WalletBadge tone="mute">闲置</WalletBadge>}{poolExpiringSoon && <WalletBadge tone="warn">即将到期</WalletBadge>}{poolExpired && <WalletBadge tone="mute">已过期</WalletBadge>}</div></div>
    <div className="flex items-baseline gap-2 flex-wrap"><span className={`font-serif leading-none ${compact ? 'text-[22px]' : 'text-[26px]'} text-[var(--ink)]`}>{pool.plan_name}</span>{pool.expires_at && <span className="text-[11px] font-mono text-[var(--ink-3)]">{'到期 '}{walletDate(pool.expires_at)}</span>}</div>
    {windows.length > 0 ? <div className="space-y-2">{windows.map(([kind, value]) => <QuotaWindowBar key={kind} kind={kind} limit={value.limit} used={value.used} windowStart={value.windowStart ?? null} />)}</div> : <div className="text-[11px] text-[var(--ink-3)]">此套餐未设置用量上限</div>}
    {!poolUsable && exhausted && <div className="text-[11px] text-[var(--err)] font-mono">{walletWindows[exhausted[0]]}{'用量已达上限, 将改扣 quota'}</div>}
  </div>;
}
export function QuotaWindowBar({ kind, limit, used, windowStart }: { kind: string; limit: number; used: number; windowStart?: string | null }) {
  const percent = Math.min(100, Math.max(0, used / limit * 100));
  const exhausted = used >= limit, warning = percent >= 80 && !exhausted;
  const background = exhausted ? 'var(--err)' : warning ? 'var(--warn)' : 'var(--accent)';
  const color = exhausted ? 'var(--err)' : 'var(--ink)';
  return <div><div className="flex items-baseline justify-between text-[11px]"><span className="text-[var(--ink-3)] font-mono">{walletWindows[kind]}</span><span className="font-mono tabular-nums" style={{ color }}>{walletMoney(used, used >= .01 ? 2 : 4)}{' / '}{walletMoney(limit)}</span></div><div className="mt-1 h-[3px] bg-[var(--rule)] overflow-hidden rounded-sm"><div style={{ width: `${percent}%`, background, height: '100%', transition: 'width 200ms ease' }} /></div><div className="mt-1 text-[10px] font-mono text-[var(--ink-3)]">{windowResetLabel(windowStart, kind)}</div></div>;
}
export function WalletFallbackArrow({ compact }: { compact?: boolean }) {
  return <div className="flex md:flex-col items-center justify-center gap-2 md:gap-1 py-1 md:py-0"><div className="text-[14px] font-mono select-none" style={{ color: 'var(--ink-3)' }} aria-hidden="true"><span className="hidden md:inline">→</span><span className="md:hidden">↓</span></div>{!compact && <div className="text-[10px] font-mono leading-tight text-center text-[var(--ink-3)] uppercase tracking-[0.08em]"><span className="md:block">pool</span><span className="md:block"> fallback</span><span className="md:block">quota</span></div>}</div>;
}
export function QuotaWallet({ quota, highlight, compact, onRecharge }: { quota: QuotaBalance | null; highlight: boolean; compact?: boolean; onRecharge?(): void }) {
  if (!quota) return <div className="border border-dashed border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]"><WalletLabel>按量 · quota</WalletLabel><div className="flex-1 flex flex-col justify-center"><div className="font-serif text-[22px] text-[var(--ink-3)] leading-tight">未充值</div><div className="text-[12px] text-[var(--ink-3)] mt-2 leading-relaxed">充值后作为兜底余额使用, 不过期</div></div><button type="button" onClick={onRecharge} className="self-start px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm">充值 →</button></div>;
  const color = quota.balance < 0 ? 'var(--err)' : 'var(--ink)';
  return <div className="border border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]" style={{ background: highlight ? 'transparent' : 'var(--rule-2)' }}>
    <div className="flex items-center justify-between gap-2"><WalletLabel>按量 · quota</WalletLabel>{highlight ? <WalletBadge tone="ok">使用中</WalletBadge> : <WalletBadge tone="mute">备用</WalletBadge>}</div>
    <div><div className={`font-serif tabular-nums leading-none ${compact ? 'text-[32px]' : 'text-[40px]'}`} style={{ color }}>{walletMoney(quota.balance)}</div><div className="text-[12px] text-[var(--ink-2)] mt-1.5">{quota.plan_name}</div><div className="text-[11px] font-mono text-[var(--ink-3)] mt-0.5">永久 · 不过期</div></div>
    <button type="button" onClick={onRecharge} className="self-start text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--accent)] hover:underline">充值 / 升级 →</button>
  </div>;
}
export function WalletSource({ currentSource, pool, quota }: { currentSource: string; pool: PoolBalance | null; quota: QuotaBalance | null }) {
  const poolName = pool?.plan_name ?? '订阅余额', quotaName = quota?.plan_name ?? '按量余额';
  const name = currentSource === 'pool' ? poolName : currentSource === 'quota' ? quotaName : null;
  return <div className="mt-4 pt-3 border-t border-[var(--rule)] flex items-center justify-between flex-wrap gap-2"><div className="text-[11px] font-mono text-[var(--ink-3)]">{name ? <Fragment>{'下一次请求优先扣'}{' '}<span className="text-[var(--ink)]">{name}</span></Fragment> : <span>当前无可扣费来源</span>}</div><div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--ink-3)]">pool → quota</div></div>;
}
