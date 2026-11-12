import { ConsoleButton } from '../../components/console-buttons.tsx';
import type { AdminRequestLog, DetailLoggingConfiguration } from './admin-log-types.ts';

export function requestDetailEmptyLabel(detail: AdminRequestLog, direction: 'inbound' | 'outbound' | 'response') {
  const state = detail.detail_capture?.state;
  if (state === 'basic') return '该请求按基础模式记录，未采集此项内容；无法追溯补回。';
  if (state === 'errors_only_skipped') return '该成功请求按“仅错误详细”模式记录，未保存此项内容。';
  if (state === 'legacy') return '该历史请求没有已保存的报文，无法追溯补回。';
  if (direction === 'outbound' && detail.detail_capture?.upstream_response_received === false) return '未保存出站报文；请求可能在连接上游前终止。';
  if (direction === 'response' && detail.detail_capture?.upstream_response_received === false) return '该请求未取得上游响应。';
  return '未采集此项内容。';
}

export function RequestDetailNotice({ detail, configuration, enabling, error, onEnable }: {
  detail: AdminRequestLog;
  configuration?: DetailLoggingConfiguration;
  enabling: boolean;
  error: string | null;
  onEnable(): void;
}) {
  const state = detail.detail_capture?.state;
  const storedMessage = state === 'basic'
    ? '这条请求在基础模式下执行，只保存了元数据，没有采集请求头、请求体和响应正文，无法追溯补回。'
    : state === 'errors_only_skipped'
      ? '这条成功请求按“仅错误详细”模式记录，未保存请求头和正文，无法追溯补回。'
      : state === 'legacy'
        ? '这条历史请求没有已保存的报文，无法追溯补回。'
        : state === 'truncated'
          ? `详细内容已脱敏，部分内容达到采集上限而截断：${(detail.detail_capture?.truncated_fields ?? []).join('、')}`
          : '详细内容已采集；密钥、Cookie、二进制和签名数据已脱敏或省略。';
  const captureEnabled = ['always', 'full'].includes(configuration?.mode ?? '') && configuration?.record_message_requests === true;
  const unavailable = !configuration || configuration.source === 'unavailable';
  return <div className="shrink-0 px-5 py-2 border-b border-[var(--rule)] text-[12.5px] text-[var(--ink-3)] space-y-2">
    <p>{storedMessage}{detail.detail_capture?.upstream_response_received === false && ' 本次未收到上游响应。'}</p>
    {configuration && <div className="flex items-center justify-between gap-3 flex-wrap">
      <span>{unavailable ? '当前采集配置读取失败，请检查系统配置。' : captureEnabled ? ['basic', 'errors_only_skipped', 'legacy'].includes(state ?? '') ? '后续请求已启用详细采集；此设置不会补回这条旧记录。' : '当前已启用后续请求的详细采集。' : '当前配置不会完整保留所有请求的详细报文。'}</span>
      {!unavailable && !captureEnabled && <ConsoleButton variant="primary" size="sm" disabled={enabling} onClick={onEnable}>{enabling ? '开启中…' : '开启后续请求详情'}</ConsoleButton>}
    </div>}
    {error && <p role="alert" className="text-[var(--err)]">{error}</p>}
  </div>;
}
