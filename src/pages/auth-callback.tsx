import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from '../locale/locale.tsx';
import { useAuth } from '../store/preserved-console.ts';
import { DataPanelSkeleton } from '../components/skeleton.tsx';

export function AuthCallbackPage() {
  const translate = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setUserFromToken = useAuth(state => state.setUserFromToken);
  const [error, setError] = useState('');
  useEffect(() => {
    const accessToken = params.get('access_token') ?? params.get('accessToken');
    const verifiedToken = params.get('verified_token') ?? params.get('verifiedToken');
    const email = params.get('email');
    const callbackError = params.get('error');
    if (callbackError) {
      setError(translate(callbackError === 'expired_token' ? 'auth.linkExpired' : callbackError === 'suspended' ? 'auth.accountSuspended' : 'auth.somethingWentWrong'));
      return;
    }
    if (accessToken) setUserFromToken(accessToken).then(() => navigate('/'));
    else if (verifiedToken && email) navigate(`/auth?step=username&verified_token=${encodeURIComponent(verifiedToken)}&email=${encodeURIComponent(email)}`);
    else setError(translate('auth.invalidCallback'));
  }, [params, navigate, setUserFromToken]);
  return error ? <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] p-4">
    <div className="text-center">
      <p className="text-[var(--err)] text-[15px] mb-4">{error}</p>
      <a href="/auth" className="text-[var(--accent)] text-[14px] font-medium hover:underline underline-offset-2">{translate('auth.backToSignIn')}</a>
    </div>
  </div> : <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] p-4">
    <div className="w-full max-w-[440px] space-y-5 rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-8"><p className="text-[var(--ink-3)] text-[14px]">{translate('auth.signingIn')}</p><DataPanelSkeleton label={translate('auth.signingIn')} formFields={2} rows={0} /></div>
  </div>;
}
