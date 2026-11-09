import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileResources } from '../api/extended-resources.ts';
import { setAccessToken } from '../api/client.ts';
import { useAuth } from '../store/preserved-console.ts';

/** Original administrator login page, with the same submission and navigation order. */
export function AdminLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [twoFactor, setTwoFactor] = useState<{ challenge_token: string; setup: boolean; qr_code?: string; secret?: string } | null>(null);
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await profileResources.adminLogin({ identifier, email: identifier, password });
      if (!result.access_token && result.challenge_token) {
        setTwoFactor({ challenge_token: result.challenge_token, setup: result.two_factor_setup_required === true, qr_code: result.qr_code, secret: result.secret });
        return;
      }
      if (!result.access_token || !result.user) throw new Error('登录响应无效');
      setAccessToken(result.access_token);
      useAuth.setState({ user: result.user, loading: false });
      navigate(result.user.role === 'vendor' ? '/admin/accounts' : '/admin');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  const verify = async () => {
    if (!twoFactor || !/^\d{6}$/.test(code)) { setError('请输入 Authenticator 中的 6 位验证码'); return; }
    setError(''); setLoading(true);
    try {
      const result = await profileResources.verifyTwoFactor({ challenge_token: twoFactor.challenge_token, code });
      if (!result.access_token || !result.user) throw new Error('二次验证响应无效');
      setAccessToken(result.access_token); useAuth.setState({ user: result.user, loading: false });
      navigate(result.user.role === 'vendor' ? '/admin/accounts' : '/admin');
    } catch (cause) { setError(cause instanceof Error ? cause.message : '验证码错误'); }
    finally { setLoading(false); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-sm px-8 py-10 bg-card rounded-2xl border border-[var(--color-gray-6)] shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-[var(--primary)] flex items-center justify-center mb-6">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary-foreground)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </div>
        <h1 className="text-[18px] font-semibold text-[var(--color-gray-1)] mb-7">{twoFactor ? '二次验证' : '后台登录'}</h1>
        {twoFactor ? <div className="flex flex-col gap-4">
          {twoFactor.setup ? <><p className="text-[13px] text-[var(--color-gray-2)]">首次登录请使用 Authenticator 扫描二维码，然后输入手机显示的 6 位验证码完成绑定。</p>{twoFactor.qr_code && <img src={twoFactor.qr_code} alt="Authenticator 绑定二维码" className="w-[240px] h-[240px] mx-auto" />}{twoFactor.secret && <p className="text-[11px] font-mono break-all text-[var(--color-gray-3)]">无法扫描时手动输入密钥：{twoFactor.secret}</p>}</> : <p className="text-[13px] text-[var(--color-gray-2)]">请输入 Authenticator 当前显示的 6 位验证码。</p>}
          <input inputMode="numeric" autoFocus maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" className="w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[20px] tracking-[0.4em] text-center font-mono outline-none bg-background focus:border-[var(--primary)]" />
          {error && <p className="text-[13px] text-[var(--err)] bg-[var(--err-weak)] rounded-lg px-3 py-2">{error}</p>}
          <button type="button" disabled={loading || code.length !== 6} onClick={() => void verify()} className="w-full py-2.5 rounded-xl text-[14px] font-semibold text-[var(--primary-foreground)]" style={{ background: loading ? 'var(--color-gray-4)' : 'var(--primary)' }}>{loading ? '验证中…' : '完成验证'}</button>
          <button type="button" disabled={loading} onClick={() => { setTwoFactor(null); setCode(''); setError(''); }} className="text-[12px] text-[var(--color-gray-3)]">返回密码登录</button>
        </div> : <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--color-gray-2)] mb-1.5">邮箱或用户名</label>
            <input type="text" autoFocus value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="admin@example.com / admin" required className="w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all bg-background focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_25%,transparent)] placeholder:text-[var(--color-gray-4)]" />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--color-gray-2)] mb-1.5">密码</label>
            <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="••••••••" required className="w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all bg-background focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_25%,transparent)] placeholder:text-[var(--color-gray-4)]" />
          </div>
          {error && <p className="text-[13px] text-[var(--err)] bg-[var(--err-weak)] rounded-lg px-3 py-2">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl text-[14px] font-semibold text-[var(--primary-foreground)] transition-all" style={{ background: loading ? 'var(--color-gray-4)' : 'var(--primary)', cursor: loading ? 'not-allowed' : 'pointer' }}>{loading ? '登录中…' : '登录'}</button>
        </form>}
      </div>
    </div>
  );
}
