import { useEffect, useState } from 'react';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { ConsoleSelect, FieldLabel } from '../../components/console-controls.tsx';
import { oauthAccountsResources, policyTemplatesResources } from '../../api/extended-resources.ts';
import type { PolicyTemplate } from '../templates/template-types.ts';
import { LoadError, SkeletonForm, SkeletonRegion } from '../../components/skeleton.tsx';

/** Explicit binding also gives historical accounts whose source cannot be
 * proven a safe way to join future template synchronization. */
export function AccountPolicyBinding({ accountId, templateId, disabled, onChange }: {
  accountId: string; templateId?: unknown; disabled: boolean; onChange(): void | Promise<void>;
}) {
  const current = typeof templateId === 'string' ? templateId : '';
  const [selected, setSelected] = useState(current);
  const [templates, setTemplates] = useState<PolicyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [revision, setRevision] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(accountId);
  useEffect(() => { setSelectedAccount(accountId); setSelected(current); setError(null); }, [accountId, current]);
  useEffect(() => {
    let disposed = false;
    setLoading(true); setError(null); setSaveFailed(false);
    policyTemplatesResources.list<{ items: PolicyTemplate[] }>().then(result => {
      if (!disposed) { setTemplates(result.items); setLoaded(true); }
    }).catch(cause => { if (!disposed) setError(cause instanceof Error ? cause.message : '策略模板读取失败'); })
      .finally(() => { if (!disposed) setLoading(false); });
    return () => { disposed = true; };
  }, [revision]);
  const save = async () => {
    setSaving(true); setError(null); setSaveFailed(false);
    try { await oauthAccountsResources.update(accountId, { policy_template_id: selected || null }); await onChange(); }
    catch (cause) { setSaveFailed(true); setError(cause instanceof Error ? cause.message : '策略模板绑定失败'); }
    finally { setSaving(false); }
  };
  if (selectedAccount !== accountId) return <SkeletonRegion label="正在加载账号策略关联"><SkeletonForm fields={1} columns={1} /></SkeletonRegion>;
  return <section className="space-y-2 border-b border-[var(--rule)] pb-4">
    {!loaded && loading ? <SkeletonRegion label="正在加载关联策略模板"><SkeletonForm fields={1} columns={1} /></SkeletonRegion> : !loaded && error ? <LoadError message={error} onRetry={() => setRevision(value => value + 1)} /> : <>
    <FieldLabel label="关联策略模板" hint="绑定时立即应用模板策略和请求选项；以后保存该模板会同步覆盖本账号的对应配置。分组、代理和历史用量保留。">
      <div className="flex items-center gap-2">
        <ConsoleSelect value={selected} disabled={disabled || loading || saving} onChange={event => setSelected(event.target.value)}>
          <option value="">未绑定（独立配置）</option>
          {current && !templates.some(template => template.id === current) && <option value={current}>原绑定模板（读取中或已移除）</option>}
          {templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}
        </ConsoleSelect>
        <ConsoleButton type="button" variant="default" size="sm" disabled={disabled || loading || saving || selected === current} onClick={() => void save()}>{saving ? '保存中…' : '应用并绑定'}</ConsoleButton>
      </div>
    </FieldLabel>
    {current && <p className="text-[12px] text-[var(--ink-3)]">当前账号跟随模板；单独修改的策略将在模板下次保存时被同步覆盖。解除关联后保留当前配置。</p>}
    {error && (saveFailed ? <p role="alert" className="text-[13px] text-[var(--err)]">{error}</p> : <LoadError compact message={error} onRetry={() => setRevision(value => value + 1)} />)}
    </>}
  </section>;
}
