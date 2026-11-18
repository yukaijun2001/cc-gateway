import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileResources } from '../api/extended-resources.ts';
import { ConsoleButton } from '../components/console-buttons.tsx';
import { ConsoleInput, FieldLabel } from '../components/console-controls.tsx';
import { Skeleton, SkeletonRegion } from '../components/skeleton.tsx';
import { LocaleToggle } from '../locale/locale.tsx';
import { useAuth } from '../store/preserved-console.ts';

const usernamePattern = /^[A-Za-z0-9_\u4e00-\u9fa5]{4,32}$/;

export function settingsRoleLabel(role: string | null | undefined) {
  return role === 'admin' ? '管理员' : role === 'user' ? '用户' : role ?? '-';
}
export function settingsRegistrationDate(value: unknown) {
  if (!value || typeof value !== 'string') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function saveErrorMessage(error: unknown) {
  // Only the existing display field is asserted as a React child. Keep the
  // original nullish fallback, including numeric/false/empty-string messages.
  if (error !== null && (typeof error === 'object' || typeof error === 'function') && 'message' in error) return (error.message ?? '保存失败') as ReactNode;
  return '保存失败';
}

export function SettingsPage() {
  const user = useAuth(state => state.user);
  const fetchMe = useAuth(state => state.fetchMe);
  const logout = useAuth(state => state.logout);
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<{qr_code:string;secret:string}|null>(null);
  const [enrollmentBusy, setEnrollmentBusy] = useState(false);
  const trimmed = username.trim();
  const valid = usernamePattern.test(trimmed);
  const changed = trimmed !== (user?.username ?? '');
  const canSave = !saving && changed && valid;
  const registered = useMemo(() => settingsRegistrationDate(user?.created_at), [user]);
  const save = async () => {
    setError(null);
    setSuccess(null);
    if (!valid) {
      setError('用户名需为 4-32 个字符，仅限字母、数字、下划线或中文');
      return;
    }
    setSaving(true);
    try {
      await profileResources.updateMe({ username: trimmed });
      await fetchMe();
      setSuccess('已保存');
    } catch (cause) {
      setError(saveErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };
  const signOut = async () => { await logout(); navigate('/auth'); };
  const showEnrollment = async () => {
    setEnrollmentBusy(true); setError(null);
    try { setEnrollment(await profileResources.twoFactorEnrollment()); }
    catch (cause) { setError(saveErrorMessage(cause)); }
    finally { setEnrollmentBusy(false); }
  };
  return <div className="max-w-[720px] mx-auto space-y-8">
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight text-[var(--ink)]">设置</h1>
      <p className="mt-1 text-[14px] text-[var(--mute)]">账户与偏好</p>
    </div>
    <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]">
      <div><h2 className="text-[14px] text-[var(--ink-2)]">账户信息</h2></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldLabel label="邮箱"><ConsoleInput type="email" value={user?.email ?? ''} disabled /></FieldLabel>
        <FieldLabel label="角色"><ConsoleInput type="text" value={settingsRoleLabel(user?.role)} disabled /></FieldLabel>
        <FieldLabel label="用户名" hint="4-32 字符，仅限字母、数字、下划线或中文"><ConsoleInput type="text" value={username} onChange={event => setUsername(event.target.value)} placeholder="输入新的用户名" autoComplete="off" /></FieldLabel>
        {registered && <FieldLabel label="注册时间"><ConsoleInput type="text" value={registered} disabled /></FieldLabel>}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <ConsoleButton variant="primary" onClick={save} disabled={!canSave}>{saving ? '保存中…' : '保存更改'}</ConsoleButton>
        {success && <span className="text-[13px] text-[var(--ok)]">{success}</span>}
        {error && <span className="text-[13px] text-[var(--err)]">{error}</span>}
      </div>
    </section>
    {user?.totp_enabled === true && <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]">
      <div><h2 className="text-[14px] text-[var(--ink-2)]">Authenticator 绑定</h2><p className="mt-1 text-[13px] text-[var(--mute)]">最高管理员账号可在另一部手机上扫描同一个二维码；原手机上的动态码不会失效。</p></div>
      {enrollmentBusy && !enrollment && <SkeletonRegion label="正在读取绑定二维码"><Skeleton className="h-[240px] w-[240px] rounded-lg" /></SkeletonRegion>}{!enrollment ? <ConsoleButton variant="default" onClick={() => void showEnrollment()} disabled={enrollmentBusy}>{enrollmentBusy ? '读取中…' : '显示绑定二维码'}</ConsoleButton> : <div className="space-y-3"><img src={enrollment.qr_code} alt="Authenticator 绑定二维码" className="w-[240px] h-[240px]" /><p className="text-[12px] font-mono break-all text-[var(--ink-3)]">手动密钥：{enrollment.secret}</p><p className="text-[12.5px] text-[var(--err)]">请只在受控环境展示二维码或密钥，绑定完成后关闭本页面。</p></div>}
    </section>}
    <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]">
      <h2 className="text-[14px] text-[var(--ink-2)]">偏好</h2>
      <FieldLabel label="语言"><div className="flex items-center gap-2">
        <LocaleToggle className="border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded hover:bg-[var(--rule-2)] transition-colors" />
        <span className="text-[12.5px] text-[var(--ink-3)]">点击切换中英文</span>
      </div></FieldLabel>
    </section>
    <section className="border border-[color-mix(in_oklab,var(--err)_30%,transparent)] bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-xs)] p-5 space-y-4">
      <div>
        <h2 className="text-[14px] font-semibold text-[var(--err)]">危险区域</h2>
        <p className="mt-1 text-[13px] text-[var(--mute)]">以下操作不可逆。如需处理请联系管理员。</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ConsoleButton variant="danger" disabled>清空请求日志</ConsoleButton>
        <ConsoleButton variant="danger" disabled>撤销所有 client</ConsoleButton>
        <ConsoleButton variant="danger" disabled>注销账户</ConsoleButton>
      </div>
    </section>
    <div className="pt-2"><ConsoleButton variant="ghost" onClick={signOut}>退出登录</ConsoleButton></div>
  </div>;
}
