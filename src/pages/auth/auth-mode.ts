export type AuthMode = 'password-login' | 'password-register' | 'magic';

export function resolveAuthMode(value: unknown): AuthMode {
  return value === 'password-login' ? 'password-login' : value === 'password-register' ? 'password-register' : 'magic';
}
