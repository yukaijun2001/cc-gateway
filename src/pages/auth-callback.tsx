import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from '../locale/locale.tsx';
import { useAuth } from '../store/preserved-console.ts';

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
  return error ? <div className="flex min-h-screen items-center justify-center bg-background">
    <div className="text-center">
      <p className="text-[var(--color-red)] text-[15px] mb-4">{error}</p>
      <a href="/auth" className="text-[var(--primary)] text-[14px] hover:underline">{translate('auth.backToSignIn')}</a>
    </div>
  </div> : <div className="flex min-h-screen items-center justify-center bg-background">
    <p className="text-[var(--color-gray-3)] text-[14px]">{translate('auth.signingIn')}</p>
  </div>;
}
