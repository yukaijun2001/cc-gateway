import { useEffect, useRef, useState } from 'react';
import { oauthAccountsResources } from '../../api/extended-resources.ts';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { ConsoleBadge } from '../../components/console-controls.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';

export interface AccountModelsStatus {
  enabled: boolean; running: boolean; refresh_requested: boolean;
  catalog_updated_at: string | null; catalog_error: string | null; probe_retry_at: string | null;
  models: { id: string; display_name: string; state: 'available' | 'unsupported' | 'unconfirmed';
    last_result?: string; checked_at?: string; reason?: string; billing_ready: boolean; official_listed: boolean }[];
  probe_usage: { requests?: number; tokens?: { input_tokens?: number; output_tokens?: number }; known_cost_usd?: number; unpriced_requests?: number };
}
const labels = { available: '已验证可用', unsupported: '明确不支持', unconfirmed: '待确认' };
const reasons: Record<string, string> = {
  inference_succeeded: '生成验证成功', model_access_denied: '官方明确拒绝该模型',
  rate_limited: '上游限流，稍后重试', authentication_failed: '凭据验证失败，等待重试',
  upstream_unavailable: '上游暂不可用', request_rejected: '请求被拒绝，尚未确认模型权限',
  invalid_probe_response: '尚未收到有效生成结果', catalog_unavailable: '官方模型目录暂不可用',
  transport_failed: '连接失败，等待重试',
  catalog_pagination_invalid: '官方目录分页异常', catalog_too_large: '官方目录超过单次探测上限',
};
const date = (value?: string | null) => value ? new Date(value).toLocaleString('zh-CN') : '尚未探测';

/** Mounted only on the model tab; polling and in-flight reads are disposed
 * when the account changes or the drawer closes. */
export function AccountModelsPanel({ accountId, readOnly = false, active = true }: { accountId: string; readOnly?: boolean; active?: boolean }) {
  const [data, setData] = useState<AccountModelsStatus | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [requested, setRequested] = useState(false);
  const loadedAccount = useRef<string | null>(null);
  useEffect(() => {
    if (loadedAccount.current !== accountId) { setData(null); setRequested(false); loadedAccount.current = accountId; }
    setError('');
    const controller = new AbortController(); let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const status = await oauthAccountsResources.models(accountId, controller.signal);
        if (controller.signal.aborted) return;
        setData(status); setError('');
        if (!status.running && !status.refresh_requested) setRequested(false);
        timer = setTimeout(() => void load(), status.running || status.refresh_requested ? 2000 : 15_000);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : '加载模型探测结果失败');
        timer = setTimeout(() => void load(), 15_000);
      }
    };
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [accountId, revision]);

  async function refresh() {
    setBusy(true); setError('');
    try {
      await oauthAccountsResources.refreshModels(accountId);
      setRequested(true); setRevision(value => value + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : '提交模型探测失败'); }
    finally { setBusy(false); }
  }
  if (loadedAccount.current !== accountId) return <DataPanelSkeleton label="正在加载账号模型可用性" columns={3} rows={5} />;
  return <section aria-label="模型可用性" className="space-y-3 text-[13px]">
    <div className="flex items-center justify-between gap-3">
      <div><div className="font-medium text-[var(--ink)]">账号模型可用性</div>
        <div className="mt-1 text-[12.5px] text-[var(--ink-3)]">官方目录更新：{date(data?.catalog_updated_at)}</div></div>
      {!readOnly && <ConsoleButton size="sm" onClick={() => void refresh()} disabled={busy || requested || data?.running || data?.refresh_requested || data?.enabled === false || !active}>
        {busy ? '提交中…' : data?.running ? '探测中…' : requested || data?.refresh_requested ? '已排队…' : '刷新模型探测'}
      </ConsoleButton>}
    </div>
    <p className="text-[12.5px] leading-5 text-[var(--ink-3)]">定时获取官方模型目录，逐个账号验证生成权限。探测会消耗少量上游额度，单独记录，不计入用户请求和账单。新模型配置价格后才对 Key 开放。</p>
    {!active && <p className="text-[var(--warn)]">账号启用后才能探测模型。</p>}
    {error && <LoadError compact={!!data} message={error} onRetry={() => setRevision(value => value + 1)} />}
    {data?.enabled === false && <p className="text-[var(--warn)]">自动模型探测已在部署配置中关闭。</p>}
    {data?.catalog_error && <p className="text-[var(--warn)]">{reasons[data.catalog_error] || '官方目录暂未更新'}。已验证记录保留至有效期结束。</p>}
    {data?.probe_retry_at && Date.parse(data.probe_retry_at) > Date.now() && <p className="text-[var(--ink-2)]">探测退避至 {date(data.probe_retry_at)}，不会将临时故障判为不支持。</p>}
    {!data && !error && <DataPanelSkeleton label="正在加载模型探测结果" columns={3} rows={5} />}
    {data && <div className="max-h-[380px] overflow-auto rounded border border-[var(--rule)]">
      <table className="w-full text-left"><thead className="sticky top-0 bg-[var(--bg)] text-[12.5px] text-[var(--ink-2)]"><tr>
        <th className="p-2 font-medium">模型</th><th className="p-2 font-medium">可用性</th><th className="p-2 font-medium">最近验证</th>
      </tr></thead><tbody>
        {data.models.map(model => <tr key={model.id} className="border-t border-[var(--rule)] align-top">
          <td className="p-2"><div className="font-medium">{model.display_name}</div><div className="break-all font-mono text-[11.5px] text-[var(--ink-3)]">{model.id}</div>
            {!model.billing_ready && <div className="mt-1 text-[12.5px] text-[var(--warn)]">待超管配置模型价格</div>}</td>
          <td className="p-2"><ConsoleBadge tone={model.state === 'available' ? 'ok' : model.state === 'unsupported' ? 'err' : 'mute'}>{labels[model.state]}</ConsoleBadge>
            {model.last_result === 'unconfirmed' && model.state === 'available' && <div className="mt-1 text-[12px] text-[var(--ink-3)]">最近探测未确认，保留有效证据</div>}
            {model.reason && <div className="mt-1 text-[12px] text-[var(--ink-3)]">{reasons[model.reason] || '等待验证'}</div>}</td>
          <td className="p-2 text-[12px] text-[var(--ink-3)]">{date(model.checked_at)}</td>
        </tr>)}
        {data.models.length === 0 && <tr><td colSpan={3} className="p-4 text-[var(--ink-3)]">暂无模型验证结果，后台会自动探测，也可手动刷新。</td></tr>}
      </tbody></table>
    </div>}
    {data && <p className="text-[12.5px] text-[var(--ink-3)]">独立探测 {data.probe_usage.requests || 0} 次 · 输入 {data.probe_usage.tokens?.input_tokens || 0} / 输出 {data.probe_usage.tokens?.output_tokens || 0} Token · 已知探测成本 ${(data.probe_usage.known_cost_usd || 0).toFixed(6)}{(data.probe_usage.unpriced_requests || 0) > 0 ? ` · ${data.probe_usage.unpriced_requests} 次待定价` : ''}</p>}
  </section>;
}
