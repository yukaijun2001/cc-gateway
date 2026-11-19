import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { profileResources } from '../api/extended-resources.ts';
import { setAccessToken } from '../api/client.ts';
import { useAuth } from '../store/preserved-console.ts';
import { defaultAuthSupportEmail, loadAuthSupportEmail } from './auth/authentication.tsx';
import { OtpCapsule } from './auth/otp-capsule.tsx';
import { AuthScene, AuthCard, AuthBubbles, AuthGo, authPrimaryButtonClass, authInputClass, authErrorClass } from './auth/auth-scene.tsx';

/** Original administrator login page, with the same submission and navigation order. */
export function AdminLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [twoFactor, setTwoFactor] = useState<{ challenge_token: string; setup: boolean; qr_code?: string; secret?: string } | null>(null);
  const [verified, setVerified] = useState(false);
  const verifiedResult = useRef<Awaited<ReturnType<typeof profileResources.verifyTwoFactor>> | null>(null);
  const navigate = useNavigate();
  const [brand, setBrand] = useState(defaultAuthSupportEmail);
  useEffect(() => {
    let active = true;
    void loadAuthSupportEmail().then(value => { if (active && value.trim()) setBrand(value.trim()); });
    return () => { active = false; };
  }, []);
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
      await useAuth.getState().fetchMe();
      useAuth.setState({ user: result.user, loading: false });
      navigate(result.user.role === 'vendor' ? '/admin/accounts' : '/admin');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  const verify = async (code: string): Promise<true | string> => {
    if (!twoFactor) return '请重新登录';
    setError(''); setLoading(true);
    try {
      const result = await profileResources.verifyTwoFactor({ challenge_token: twoFactor.challenge_token, code });
      if (!result.access_token || !result.user) throw new Error('二次验证响应无效');
      verifiedResult.current = result;
      return true;
    } catch (cause) { return cause instanceof Error ? cause.message : '验证码错误'; }
    finally { setLoading(false); }
  };
  const finish = async () => {
    const result = verifiedResult.current;
    if (!result?.access_token || !result.user) return;
    setAccessToken(result.access_token); await useAuth.getState().fetchMe(); useAuth.setState({ user: result.user, loading: false });
    navigate(result.user.role === 'vendor' ? '/admin/accounts' : '/admin');
  };
  return (
    <AuthScene brand={brand}>
      <AuthCard error={error} busy={loading} celebrateKey={verified ? '2fa-ok' : twoFactor ? '2fa' : ''} shakeOnError={!twoFactor}>
        <Link to="/auth" title="返回登录页" aria-label="返回登录页" className="absolute left-1/2 top-6 z-10 -translate-x-1/2 sm:top-7 flex items-center justify-center w-11 h-11 rounded-full bg-[var(--auth-glass)] backdrop-blur-md border border-[var(--rule)] shadow-[var(--shadow-xs)] text-[var(--ink)] hover:bg-[var(--muted)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="auth-step" key={twoFactor ? '2fa' : 'password'}>
          <div className="inline-flex items-center gap-1.5 h-6 px-2.5 mb-3 rounded-full bg-[var(--accent-weak)] text-[12px] font-semibold text-[var(--accent)]">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            Admin
          </div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--ink)] mb-6">{twoFactor ? '二次验证' : '后台登录'}</h1>
          {twoFactor ? <div className="flex flex-col gap-4">
            {twoFactor.setup ? <><p className="text-[14px] text-[var(--ink-2)]">首次登录请使用 Authenticator 扫描二维码，然后输入手机显示的 6 位验证码完成绑定。</p>{twoFactor.qr_code && <img src={twoFactor.qr_code} alt="Authenticator 绑定二维码" className="w-[240px] h-[240px] mx-auto rounded-[12px] bg-white p-2" />}{twoFactor.secret && <p className="text-[12px] font-mono break-all text-[var(--ink-3)]">无法扫描时手动输入密钥：{twoFactor.secret}</p>}</> : <p className="text-[14px] text-[var(--ink-2)]">请输入 Authenticator 当前显示的 6 位验证码。</p>}
            <OtpCapsule onVerify={verify} onAccepted={() => setVerified(true)} onVerified={finish} onError={setError} />
            {error && <p className={authErrorClass}>{error}</p>}
            <button type="button" disabled={loading || verified} onClick={() => { setTwoFactor(null); setError(''); }} className="text-[13px] text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors disabled:opacity-40">返回密码登录</button>
          </div> : <form onSubmit={submit} className="flex flex-col gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-[var(--ink-2)] mb-2">邮箱或用户名</label>
              <input type="text" autoFocus value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="admin@example.com / admin" required className={authInputClass} />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[var(--ink-2)] mb-2">密码</label>
              <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="••••••••" required className={authInputClass} />
            </div>
            {error && <p className={authErrorClass}>{error}</p>}
            <button type="submit" data-splash disabled={loading} className={`${authPrimaryButtonClass} mt-2`}>{loading ? <AuthBubbles label="登录中…" /> : <AuthGo label="登录" />}</button>
          </form>}
        </div>
      </AuthCard>
    </AuthScene>
  );
}
