import { useEffect, useId, useState } from 'react';
import { ConsoleButton } from '../../components/console-buttons.tsx';

export function RequestLogError({ message, copyText }: {
  message?: string | null;
  copyText(value: string): Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle');
  const contentId = useId();
  useEffect(() => {
    setExpanded(false);
    setCopyState('idle');
  }, [message]);

  if (!message) return <span className="text-[var(--ink-3)]">-</span>;
  const canExpand = message.length > 60;
  const text = canExpand && !expanded ? `${message.slice(0, 60)}...` : message;
  const copy = async () => {
    setCopyState('copying');
    try {
      await copyText(message);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  return <div className="w-[248px] max-w-full space-y-2" onClick={event => event.stopPropagation()}>
    <div id={contentId} className={`whitespace-pre-wrap break-all text-[var(--err)] select-text ${expanded ? 'max-h-[360px] overflow-y-auto overscroll-contain' : ''}`}>
      {text}
    </div>
    <div className="flex items-center gap-1">
      {canExpand && <ConsoleButton type="button" variant="ghost" size="sm" aria-expanded={expanded} aria-controls={contentId} aria-label={expanded ? '收起完整错误' : '展开完整错误'} onClick={() => setExpanded(value => !value)}>
        {expanded ? '收起' : '展开'}
      </ConsoleButton>}
      <ConsoleButton type="button" variant="ghost" size="sm" aria-label="复制完整错误" disabled={copyState === 'copying'} onClick={() => void copy()}>
        {copyState === 'copying' ? '复制中…' : copyState === 'copied' ? '已复制' : '复制'}
      </ConsoleButton>
    </div>
    {copyState === 'failed' && <p role="alert" className="text-[12px] text-[var(--err)]">复制失败，请选中文本复制。</p>}
  </div>;
}
