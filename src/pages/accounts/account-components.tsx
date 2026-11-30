import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleBadge } from '../../components/console-controls.tsx';
import { GroupBadge } from '../../components/group-badge.tsx';
import { Skeleton, SkeletonText } from '../../components/skeleton.tsx';
import claudeOrangeIcon from '../../assets/claude-orange.png';
import type { AccountRecord } from './page-types.ts';
import type { AccountCardProps, AccountMetricProps, AccountModelUsageData, AccountUsageSummaryProps } from './account-display-types.ts';
import { accountFableUsage, accountPlanLabel, accountTypeLabel, accountBackend, accountBackendLabel, accountStatusTone, accountStatusLabel, accountHealthLabel, accountLastUsed, accountDuration, accountTimestamp, accountMoney, accountLimitBadge } from './account-helpers.ts';
import { accountAvatarColor, accountCostRequestLabel, accountCreatedDate, accountFableAccess, accountFableWindowLabel, accountModelGeneratedAt, accountModelMoney, accountProviderArtwork, accountResetLabel, accountUsageColor, accountUsagePercent, accountWindowColors, dockerArtworkColor, dockerArtworkPath, isExpiredAccessOnly } from './account-display-helpers.ts';

export function AccountCard({ row, groups, groupsPending = false, onOpen, onReauthorize, selectable = false, selected = false, onSelect, modelUsage, modelUsageGeneratedAt, accountPolicyVisible = true, usageLoading = false, modelUsageLoading = false }: AccountCardProps) {
  const utilization = row.stats.claude_utilization, openai = row.provider === 'openai', openaiOauth = openai && row.auth_kind === 'oauth', codexUsage = row.stats.openai_codex_usage;
  const fable = accountFableUsage(utilization);
  const memberships = (Array.isArray(row.group_ids) && row.group_ids.length > 0 ? row.group_ids : row.group_id ? [row.group_id] : []).map(id => {
    const group = groups.find(item => item.id === id);
    return { id, name: group?.name ?? null, color: group?.color ?? null };
  });
  const plan = row.provider !== 'openai' && row.auth_kind !== 'api_key' ? accountPlanLabel(row.subscription_info) : accountTypeLabel(row.account_type);
  const backend = accountBackend(row.inference_backend), docker = backend === 'docker';
  return <div className="relative">
    {selectable && <div className="absolute left-3 top-3 z-10" onClick={event => event.stopPropagation()}><ConsoleCheckbox checked={selected} onChange={event => onSelect?.(event.target.checked)} aria-label={`选择 ${row.name}`} /></div>}
    <button onClick={onOpen} className={`relative h-full w-full text-left border bg-[var(--surface)] rounded-lg p-3 ${onReauthorize ? 'pb-14' : ''} flex flex-col gap-3 hover:border-[var(--ink-3)] hover:shadow-sm cg-t-card ${selected ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]' : 'border-[var(--rule)]'}`}>
      <div className="absolute right-3 top-3 flex items-center gap-1.5">{docker && <DockerLogo />}<ProviderLogo provider={row.provider} /></div>
      <div className={`flex items-start gap-2 min-w-0 ${docker ? 'pr-16' : 'pr-8'} ${selectable ? 'pl-7' : ''}`}>
        <AccountAvatar name={row.name} type={row.account_type} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[14px] font-semibold text-[var(--ink)] truncate">{row.name}</span>
            <ConsoleBadge tone={accountStatusTone(row.status)}>{accountStatusLabel(row.status)}</ConsoleBadge>
            {['token_error', 'revoked', 'identity_verification_required'].includes(row.health_status) && <ConsoleBadge tone="err">{accountHealthLabel(row.health_status)}</ConsoleBadge>}
            <ConsoleBadge tone={docker ? 'info' : 'mute'}>{accountBackendLabel(backend)}</ConsoleBadge>
            {plan && <ConsoleBadge tone="mute">{plan}</ConsoleBadge>}
            {row.status === 'active' && row.stats.cooldown && <ConsoleBadge tone="warn">冷却</ConsoleBadge>}
            {accountRecoveryBadge(row)}
            {row.proxy_block_reason && <ConsoleBadge tone="err">代理不可用</ConsoleBadge>}
          </div>
          <div className="text-[12.5px] text-[var(--ink-3)] truncate">{row.email || row.account_type || '-'}{' · '}{accountLastUsed(row.last_used_at)}</div>
          <div className="text-[12px] text-[var(--ink-3)] truncate">{'添加 '}{accountCreatedDate(row.created_at)}{docker && ` · P${row.proxy_generation ?? '-'} / T${row.token_revision ?? '-'}`}</div>
          {row.status === 'active' && row.stats.cooldown && row.stats.cooldown_reason && <div className="text-[12px] text-[var(--warn)] truncate mt-0.5">{row.stats.cooldown_reason}{row.stats.cooldown_remaining_seconds > 0 ? ` · ${accountDuration(row.stats.cooldown_remaining_seconds)}` : ''}</div>}
          {row.proxy_block_reason && <div className="text-[12px] text-[var(--err)] truncate mt-0.5">{row.proxy_block_reason}</div>}
          {!row.stats.cooldown && !row.proxy_block_reason && row.last_error && !(row.outbound_proxy_id && row.last_error.startsWith('Bound outbound proxy')) && <div title={row.last_error} className="text-[12px] text-[var(--err)] truncate mt-0.5">{row.last_error}</div>}
          {row.status === 'disabled' && row.disabled_at && <div className="text-[12px] text-[var(--ink-3)] truncate mt-0.5">{'停用于 '}{accountTimestamp(row.disabled_at)}</div>}
          {memberships.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{memberships.map((group, index) => <GroupBadge key={index} id={group.id} name={group.name} color={group.color} pending={groupsPending} />)}</div>}
        </div>
      </div>
      {openaiOauth ? <div className="grid grid-cols-2 gap-x-3 gap-y-2" title={codexUsage ? [`5h: ${accountResetLabel(codexUsage.five_hour?.resets_at) || '重置时间未知'}`, `7d: ${accountResetLabel(codexUsage.seven_day?.resets_at) || '重置时间未知'}`].join('\n') : '暂无 OpenAI 用量数据'}>
        <AccountUsageBar label="OpenAI 5h" percentage={codexUsage?.five_hour?.used_percent ?? 0} color={accountWindowColors.five_hour} valueLabel={codexUsage?.five_hour ? undefined : '—'} />
        <AccountUsageBar label="OpenAI 7d" percentage={codexUsage?.seven_day?.used_percent ?? 0} color={accountWindowColors.seven_day} valueLabel={codexUsage?.seven_day ? undefined : '—'} />
      </div> : openai ? <div className="rounded-md bg-[var(--mute-bg)] px-2 py-1.5 text-[12px] text-[var(--ink-3)]">OpenAI API Key 按量计费，无 5h / 7d 订阅额度窗口</div> : <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <AccountUsageBar label="5h" percentage={accountUsagePercent(utilization?.five_hour)} color={accountWindowColors.five_hour} valueLabel={row.stats.official_quota_status?.five_hour === 'disabled' ? '无 5h 限制' : undefined} />
        <AccountUsageBar label="7d" percentage={accountUsagePercent(utilization?.seven_day)} color={accountWindowColors.seven_day} />
        <AccountUsageBar label="Fable 5" percentage={accountUsagePercent(fable)} color={accountWindowColors.fable} valueLabel={accountFableAccess(row.stats, row.subscription_info) ?? (fable ? undefined : accountFableWindowLabel(fable))} />
        <AccountUsageBar label="Sonnet" percentage={accountUsagePercent(utilization?.seven_day_sonnet)} color={accountWindowColors.sonnet} />
      </div>}
      <AccountUsageWindowsDisplay row={row} loading={usageLoading} />
      <div className="grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-2">
        <div><div className="text-[12px] text-[var(--ink-3)]">Opus 已用额度</div><AccountModelUsage usage={modelUsage} model="opus" generatedAt={modelUsageGeneratedAt} loading={modelUsageLoading} /></div>
        <div><div className="text-[12px] text-[var(--ink-3)]">Fable 已用额度</div><AccountModelUsage usage={modelUsage} model="fable" generatedAt={modelUsageGeneratedAt} loading={modelUsageLoading} /></div>
      </div>
      <AccountRuntimeStatus row={row} policyVisible={accountPolicyVisible} />
      <AccountThroughput row={row} />
      <div className="pt-2 border-t border-[var(--rule-2)] flex items-center justify-between text-[12.5px] text-[var(--ink-3)] tabular-nums"><span>{(row.stats?.daily_req ?? 0).toLocaleString()}{' 请求'}</span><span>{(row.stats?.daily_tok ?? 0).toLocaleString()}{' tok'}</span><span className="text-[var(--ink)] font-medium">{accountMoney(row.stats?.daily_cost)}</span></div>
    </button>
    {onReauthorize && <div className="absolute bottom-3 right-3"><ConsoleButton variant="default" size="sm" onClick={onReauthorize}>重新授权</ConsoleButton></div>}
  </div>;
}
export function AccountModelUsage({ usage, model, generatedAt, loading = false }: { usage?: AccountModelUsageData | null; model: string; generatedAt?: string | null; loading?: boolean }) {
  // While loading, reserve the two detail lines the loaded value will have so the card does not grow.
  if (loading && !usage) return <div className="min-w-[130px] space-y-1" aria-hidden="true"><div className="text-[13px]"><SkeletonText width="4.5em" /></div><div className="text-[12px] space-y-0.5"><div><SkeletonText width="5em" /></div><div><SkeletonText width="9em" /></div></div></div>;
  return <div className="min-w-[130px] space-y-1 tabular-nums" title={accountModelGeneratedAt(generatedAt)}><div className="text-[13px] text-[var(--ink)]">{accountModelMoney(usage?.today[model])}<span className="ml-1 text-[12px] text-[var(--ink-3)]">今日</span></div>{usage && <div className="text-[12px] text-[var(--ink-3)] space-y-0.5"><div>{'5h '}{accountModelMoney(usage.five_hour[model])}</div><div>{'7d '}{accountModelMoney(usage.seven_day[model])}{' · 30d '}{accountModelMoney(usage.thirty_day[model])}</div></div>}</div>;
}
export function AccountUsageSummary({ usage, generatedAt, onRefresh, loading = false, error, message, scopeLabel }: AccountUsageSummaryProps) {
  return <div data-model-usage-summary={true} className="overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]">
    {onRefresh && <ConsoleButton type="button" size="sm" className="m-3" disabled={loading} aria-busy={loading} onClick={onRefresh}>{loading ? '获取中…' : '获取 Opus / Fable 用量'}</ConsoleButton>}
    {error ? <p role="alert" className="px-4 pb-2 text-xs text-[var(--err)]">{error}{generatedAt ? '，仍显示上次统计。' : ''}</p> : message && <p role="status" className="px-4 pb-2 text-xs text-[var(--ink-3)]">{message}</p>}
    <div className="grid grid-cols-2">{['opus', 'fable'].map(model => <div key={model} className="px-4 py-3 border-r last:border-r-0 border-[var(--rule)]"><div className="text-[12.5px] text-[var(--ink-3)]">{'今日 '}{model === 'opus' ? 'Opus' : 'Fable'}{' 已用额度'}</div>{loading && !usage ? <><div className="mt-1 text-[22px]"><SkeletonText width="4em" /></div><div className="mt-1 text-[12px]"><SkeletonText width="13em" /></div></> : <><div className="mt-1 text-[22px] tabular-nums">{accountModelMoney(usage?.today[model])}</div><div className="mt-1 text-[12px] text-[var(--ink-3)]">{'5h '}{accountModelMoney(usage?.five_hour[model])}{' · 7d '}{accountModelMoney(usage?.seven_day[model])}{' · 30d '}{accountModelMoney(usage?.thirty_day[model])}</div></>}</div>)}</div>
    <p className="px-4 pb-2 text-[12px] text-[var(--ink-3)]">{'账号消耗金额（缓存补偿前） · '}{accountModelGeneratedAt(generatedAt)}</p>
    {scopeLabel && <p className="px-4 pb-2 text-[12px] text-[var(--ink-3)]">{scopeLabel}</p>}
  </div>;
}
export function AccountUsageWindowsDisplay({ row, compact = false, loading = false }: { row: AccountRecord; compact?: boolean; loading?: boolean }) {
  const windows = row.usage_windows;
  if (loading && !windows) return <div aria-hidden="true" className={compact ? 'flex flex-col gap-0.5 text-[12px] leading-4' : 'grid grid-cols-3 gap-2 rounded-md bg-[var(--mute-bg)] px-2 py-1.5 text-[12px]'}>{['5h', '7d', '30d'].map(label => <span key={label} className="truncate"><span className="text-[var(--ink-2)]">{label}</span>{' '}<SkeletonText width="5.5em" className="cg-skeleton-inset" /></span>)}</div>;
  const five = windows ? accountCostRequestLabel(windows.cost_5h, windows.req_5h) : '未加载';
  const seven = windows ? accountCostRequestLabel(windows.cost_7d, windows.req_7d) : '未加载';
  const thirty = windows ? accountCostRequestLabel(windows.cost_30d, windows.req_30d) : '未加载';
  const title = windows ? `5h: ${five}, ${Math.max(0, (windows.tokens_5h ?? 0) as number).toLocaleString()} token\n7d: ${seven}, ${Math.max(0, (windows.tokens_7d ?? 0) as number).toLocaleString()} token\n30d: ${thirty}, ${Math.max(0, (windows.tokens_30d ?? 0) as number).toLocaleString()} token` : undefined;
  return <div title={title} className={compact ? 'flex flex-col gap-0.5 text-[12px] leading-4 text-[var(--ink-3)] tabular-nums' : 'grid grid-cols-3 gap-2 rounded-md bg-[var(--mute-bg)] px-2 py-1.5 text-[12px] text-[var(--ink-3)] tabular-nums'}><span className="truncate"><span className="text-[var(--ink-2)]">5h</span>{' '}{five}</span><span className="truncate"><span className="text-[var(--ink-2)]">7d</span>{' '}{seven}</span><span className="truncate"><span className="text-[var(--ink-2)]">30d</span>{' '}{thirty}</span></div>;
}
export function accountRecoveryBadge(row: AccountRecord) {
  return row.recovery_state === 'scheduled' && isExpiredAccessOnly(row.last_error) ? <ConsoleBadge tone="err">OAT 已过期（无 refresh_token）</ConsoleBadge>
    : row.recovery_state === 'scheduled' ? <ConsoleBadge tone="warn">{'等待重试 '}{row.recovery_attempts ?? 0}{'/3'}</ConsoleBadge>
      : row.recovery_state === 'running' ? <ConsoleBadge tone="warn">正在恢复</ConsoleBadge>
        : row.recovery_state === 'failed' ? <ConsoleBadge tone="err">{isExpiredAccessOnly(row.last_error) ? 'OAT 需重新导入' : '异常重试失败'}</ConsoleBadge> : null;
}
export function AccountMetric({ label, value, hint, tone, onClick, title }: AccountMetricProps) {
  const color = tone === 'warn' ? 'text-[var(--warn)]' : tone === 'err' ? 'text-[var(--err)]' : 'text-[var(--ink)]';
  const className = `border border-[var(--rule)] bg-[var(--surface)] rounded px-3 py-2 min-w-[120px] flex flex-col ${onClick ? 'cursor-pointer hover:border-[var(--accent)] transition-colors' : ''}`;
  const children = <Fragment><span className="text-[12px] text-[var(--ink-3)]">{label}</span><span className={`tabular-nums text-[20px] leading-tight ${color}`}>{value}</span>{hint && <span className="text-[12px] text-[var(--ink-3)] mt-0.5">{hint}</span>}</Fragment>;
  return onClick ? <button type="button" className={`${className} text-left`} onClick={onClick} title={title}>{children}</button> : <div className={className} title={title}>{children}</div>;
}
export function AccountAvatar({ name, type, size = 28 }: { name: string; type?: string | null; size?: number }) {
  const initial = (name.charAt(0) || '?').toUpperCase();
  return <div className="flex items-center justify-center font-semibold rounded-[8px] shrink-0 select-none" style={{ width: size, height: size, fontSize: size * .45, background: 'var(--mute-bg)', color: 'var(--icon-foreground)' }} data-account-type={type ?? undefined}>{initial}</div>;
}
export function ProviderCorner({ provider }: { provider: string }) {
  if (provider === 'anthropic') return <img src={claudeOrangeIcon} width={14} height={14} alt="Claude 账号" className="pointer-events-none absolute left-0.5 top-0.5 z-[1] object-contain" />;
  if (provider !== 'openai') return null;
  return <svg viewBox="0 0 12 12" className="pointer-events-none absolute left-0 top-0 z-[1] h-3 w-3" style={{ color: '#111111' }} aria-hidden="true"><path d="M0 0h12L0 12V0z" fill="currentColor" /></svg>;
}
export function DockerCorner() { return <svg viewBox="0 0 12 12" className="pointer-events-none absolute left-0 bottom-0 z-[1] h-3 w-3" style={{ color: dockerArtworkColor }} aria-hidden="true"><path d="M0 0v12h12L0 0z" fill="currentColor" /></svg>; }
export function AccountField({ label, value }: { label?: ReactNode; value?: ReactNode }) { return <div className="flex items-baseline justify-between gap-2 leading-5"><span className="shrink-0 text-[12px] text-[var(--ink-3)]">{label}</span><span className="min-w-0 text-right tabular-nums text-[12.5px] text-[var(--ink)]">{value}</span></div>; }
export function AccountThroughput({ row }: { row: AccountRecord }) {
  const rpm = row.stats.rpm ?? 0, tpm = row.stats.tpm ?? 0, concurrent = row.stats.concurrent ?? 0, maximum = row.max_rpm ?? 0;
  const tone = maximum > 0 && rpm >= maximum ? 'err' : maximum > 0 && rpm / maximum >= .8 ? 'warn' : 'ok';
  return <div className="grid grid-cols-3 gap-2 text-[12.5px]"><AccountTinyMetric label="RPM" value={rpm.toLocaleString()} tone={tone} sub={maximum > 0 ? `/${maximum}` : undefined} /><AccountTinyMetric label="TPM" value={tpm >= 1e3 ? `${(tpm / 1e3).toFixed(1)}k` : String(tpm)} /><AccountTinyMetric label="并发" value={String(concurrent)} /></div>;
}
export function AccountRuntimeStatus({ row, policyVisible }: { row: AccountRecord; policyVisible?: boolean }) {
  const used = row.stats.session_slots?.used ?? row.stats.active_sessions ?? 0, max = row.stats.session_slots?.max ?? row.max_sessions ?? 0, disguise = row.stats.disguise;
  const docker = accountBackend(row.inference_backend) === 'docker', status = accountLimitBadge(used, max, policyVisible) ?? { text: `${used}/—`, tone: 'mute' };
  return <div className="flex items-center justify-between gap-2 text-[12.5px]"><span className="inline-flex items-center gap-1.5 text-[var(--ink-3)]"><span className="text-[12px]">Slots</span><span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: `var(--${status.tone})` }} /><span className="tabular-nums text-[var(--ink-2)]">{status.text}</span></span><span className="inline-flex items-center gap-1.5 text-[var(--ink-3)]"><span className="text-[12px]">{docker ? 'Runtime' : 'CC'}</span>{docker ? <span className="font-mono text-[var(--ink-2)]">Docker</span> : disguise?.learned ? <Fragment><span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--ok)' }} /><span className="tabular-nums text-[var(--ink-2)]">{disguise.tools_count}{' tools'}</span></Fragment> : <Fragment><span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--ink-3)' }} /><span className="font-mono text-[var(--ink-3)]">未学</span></Fragment>}</span></div>;
}
export function AccountTinyMetric({ label, value, sub, tone }: { label?: ReactNode; value?: ReactNode; sub?: ReactNode; tone?: string }) {
  const color = tone === 'warn' ? 'text-[var(--warn)]' : tone === 'err' ? 'text-[var(--err)]' : 'text-[var(--ink)]';
  return <div className="flex flex-col items-start bg-[var(--rule-2)] rounded px-2 py-1"><span className="text-[12px] text-[var(--ink-3)]">{label}</span><span className="flex items-baseline gap-0.5"><span className={`tabular-nums text-[14px] leading-tight ${color}`}>{value}</span>{sub && <span className="text-[12px] text-[var(--ink-3)] tabular-nums">{sub}</span>}</span></div>;
}
export function ProviderLogo({ provider, size = 24, className = '' }: { provider: string; size?: number; className?: string }) {
  const artwork = accountProviderArtwork[provider]!;
  return <span className={`inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size, color: artwork.logoColor }} title={`${artwork.label} 账号`} role="img" aria-label={`${artwork.label} 账号`}><svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path fillRule={artwork.fillRule} clipRule={artwork.fillRule} d={artwork.path} /></svg></span>;
}
export function DockerLogo({ size = 20, className = '' }: { size?: number; className?: string }) { return <span className={`inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size, color: 'var(--icon-foreground)' }} title="Docker 内置运行时账号" role="img" aria-label="Docker 内置运行时账号"><svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d={dockerArtworkPath} /></svg></span>; }
export function AccountUsageBar({ label, percentage, color, valueLabel }: { label?: ReactNode; percentage?: number | null; color: string; valueLabel?: ReactNode }) {
  const percent = Math.min(100, Math.max(0, percentage ?? 0)), fill = accountUsageColor(percent, color);
  return <div><div className="flex justify-between text-[12px] mb-1"><span className="text-[var(--ink-3)]">{label}</span><span className="text-[var(--ink)] font-semibold tabular-nums">{valueLabel ?? `${percent.toFixed(1)}%`}</span></div><div className="h-[3px] bg-[var(--rule-2)] rounded-full overflow-hidden"><div className="h-full rounded-full cg-t-bar" style={{ width: `${percent}%`, background: fill }} /></div></div>;
}

/** Placeholder with the same structure and line heights as AccountCard. */
export function AccountCardSkeleton() {
  const bar = (key: string) => <div key={key}><div className="flex justify-between text-[12px] mb-1"><SkeletonText width="2.5em" /><SkeletonText width="3em" /></div><div className="h-[3px] bg-[var(--rule-2)] rounded-full" /></div>;
  const inset = 'cg-skeleton-inset';
  return <div aria-hidden="true" className="relative h-full border border-[var(--rule)] bg-[var(--surface)] rounded-lg p-3 flex flex-col gap-3">
    <Skeleton className="absolute right-3 top-3 w-6 h-6 rounded-full" />
    <div className="flex items-start gap-2 min-w-0 pr-8">
      <Skeleton className="w-7 h-7 rounded-[8px] shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap"><span className="text-[14px] font-semibold"><SkeletonText width="7.5em" /></span><Skeleton className="h-6 w-11 rounded-full" /><Skeleton className="h-6 w-14 rounded-full" /><Skeleton className="h-6 w-10 rounded-full" /></div>
        <div className="text-[12.5px]"><SkeletonText width="13em" /></div>
        <div className="text-[12px]"><SkeletonText width="7em" /></div>
        <div className="mt-1 flex flex-wrap gap-1"><Skeleton className="h-6 w-16 rounded-full" /></div>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-x-3 gap-y-2">{['5h', '7d', 'fable', 'sonnet'].map(bar)}</div>
    <div className="grid grid-cols-3 gap-2 rounded-md bg-[var(--mute-bg)] px-2 py-1.5 text-[12px]">{[0, 1, 2].map(index => <span key={index}><SkeletonText width="85%" className={inset} /></span>)}</div>
    <div className="grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-2">{['opus', 'fable'].map(model => <div key={model}><div className="text-[12px]"><SkeletonText width="6em" /></div><AccountModelUsage model={model} loading /></div>)}</div>
    <div className="flex items-center justify-between gap-2 text-[12.5px]"><SkeletonText width="5em" /><SkeletonText width="7em" /></div>
    <div className="grid grid-cols-3 gap-2 text-[12.5px]">{[0, 1, 2].map(index => <div key={index} className="flex flex-col items-start bg-[var(--rule-2)] rounded px-2 py-1"><span className="text-[12px]"><SkeletonText width="2.5em" className={inset} /></span><span className="text-[14px] leading-tight"><SkeletonText width="2em" className={inset} /></span></div>)}</div>
    <div className="pt-2 border-t border-[var(--rule-2)] flex items-center justify-between text-[12.5px]"><SkeletonText width="4em" /><SkeletonText width="5em" /><SkeletonText width="3.5em" /></div>
  </div>;
}
