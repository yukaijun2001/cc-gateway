import { AccountAvatar, AccountUsageSummary, AccountUsageWindowsDisplay } from './account-components.tsx';
import { AccountUsageDial, AccountDetailValue, AccountDetailStatistic } from './account-support.tsx';
import { ConsoleBadge } from '../../components/console-controls.tsx';
import { DataPanelSkeleton } from '../../components/skeleton.tsx';
import { AccountReportStatus } from './account-report-status.tsx';
import { accountBackend, accountBackendLabel, accountPlanLabel, accountStatusLabel, accountStatusTone, accountLastUsed, accountFableUsage } from './account-helpers.ts';
import { accountWindowColors, accountResetLabel, accountFableWindowLabel } from './account-display-helpers.ts';
import type { ConsoleUser } from '../../store/console-state.ts';
import type { AccountDetailSnapshot } from './account-details-types.ts';
import type { AccountWindow } from './account-types.ts';

/** The same source scope is used by the list, tab restore and drawer preview. */
export function accountDetailScope(actor: ConsoleUser | null | undefined, revision: number): string {
  return JSON.stringify([revision, actor?.id, actor?.role, actor?.vendor_role, actor?.parent_vendor_id, actor?.agent_id,
    actor?.can_view_pool_accounts, actor?.can_view_account_policy, actor?.can_edit_account_policy, actor?.account_policy_access,
    Array.isArray(actor?.permissions) ? [...actor.permissions].sort() : actor?.permissions]);
}

const known = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const count = (value: unknown) => known(value) ? value.toLocaleString() : '—';
const percent = (value?: AccountWindow | null, field: 'utilization' | 'used_percent' = 'utilization') => known(value?.[field]) ? value[field]! : null;

/** Display only. These card values never initialize editable policy or authorize an action. */
export function AccountDetailPreview({ snapshot }: { snapshot: AccountDetailSnapshot }) {
  const account = snapshot.account, stats = account.stats, quota = stats.claude_utilization;
  const fable = accountFableUsage(quota), openai = account.provider === 'openai';
  const backend = accountBackend(account.inference_backend);
  return <div data-account-detail-preview={true} className="space-y-5">
    <p role="status" className="text-[12px] text-[var(--ink-3)]">已显示账号卡片快照，正在补全详情…</p>
    <AccountReportStatus report={snapshot.report} />
    <section className="flex items-start gap-3">
      <AccountAvatar name={account.name} type={account.account_type} size={44} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap"><span className="text-[17px] font-semibold text-[var(--ink)] truncate">{account.name}</span>
          <ConsoleBadge tone={accountStatusTone(account.status)}>{accountStatusLabel(account.status)}</ConsoleBadge>
          {account.subscription_info && <ConsoleBadge tone="mute">{accountPlanLabel(account.subscription_info)}</ConsoleBadge>}
          <ConsoleBadge tone={backend === 'docker' ? 'info' : 'mute'}>{accountBackendLabel(backend)}</ConsoleBadge>
        </div>
        <div className="text-[12.5px] text-[var(--ink-3)] mt-1">{account.email || '—'} · 最后使用 {accountLastUsed(account.last_used_at)}</div>
      </div>
    </section>
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {openai ? <><AccountUsageDial label="5 小时" percentage={percent(stats.openai_codex_usage?.five_hour, 'used_percent')} color={accountWindowColors.five_hour} resetIn={accountResetLabel(stats.openai_codex_usage?.five_hour?.resets_at)} />
          <AccountUsageDial label="7 天" percentage={percent(stats.openai_codex_usage?.seven_day, 'used_percent')} color={accountWindowColors.seven_day} resetIn={accountResetLabel(stats.openai_codex_usage?.seven_day?.resets_at)} /></>
          : <><AccountUsageDial label="5 小时" percentage={percent(quota?.five_hour)} color={accountWindowColors.five_hour} resetIn={stats.official_quota_status?.five_hour === 'disabled' ? '已取消 5 小时限制' : accountResetLabel(quota?.five_hour?.resets_at)} />
            <AccountUsageDial label="7 天" percentage={percent(quota?.seven_day)} color={accountWindowColors.seven_day} resetIn={accountResetLabel(quota?.seven_day?.resets_at)} />
            <AccountUsageDial label="Fable 5" percentage={percent(fable)} color={accountWindowColors.fable} resetIn={accountResetLabel(fable?.resets_at) || accountFableWindowLabel(fable)} />
            <AccountUsageDial label="Sonnet" percentage={percent(quota?.seven_day_sonnet)} color={accountWindowColors.sonnet} resetIn={accountResetLabel(quota?.seven_day_sonnet?.resets_at)} /></>}
      </div>
      <div className="bg-[var(--mute-bg)] rounded-lg p-3 space-y-2"><div className="text-[12px] font-semibold text-[var(--ink-3)] mb-1">卡片状态快照</div>
        <AccountDetailValue label="并发" value={count(stats.concurrent)} /><AccountDetailValue label="RPM" value={count(stats.rpm)} />
        <AccountDetailValue label="TPM" value={count(stats.tpm)} /><AccountDetailValue label="会话" value={count(stats.active_sessions)} />
      </div>
    </section>
    <DataPanelSkeleton label="正在加载策略、会话和管理权限" rows={3} columns={3} />
    <section className="pt-4 border-t border-[var(--rule)] grid grid-cols-3 gap-4">
      <AccountDetailStatistic label="今日请求" value={count(stats.daily_req)} /><AccountDetailStatistic label="今日 Token" value={count(stats.daily_tok)} />
      <AccountDetailStatistic label="今日费用" value={known(stats.daily_cost) ? `$${stats.daily_cost.toFixed(2)}` : '—'} />
    </section>
    {account.usage_windows && <AccountUsageWindowsDisplay row={account} />}
    <section aria-label="该账号已消耗金额"><h3 className="mb-2 text-[13px] text-[var(--ink-2)]">该账号已消耗金额</h3>
      <AccountUsageSummary usage={snapshot.modelUsage} generatedAt={snapshot.modelUsageGeneratedAt} loading={!snapshot.modelUsage} scopeLabel="当前账号 · 卡片快照" />
    </section>
  </div>;
}
