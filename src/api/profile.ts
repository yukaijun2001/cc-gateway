import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';
import type { ConsoleUser } from '../store/console-state.ts';

export interface AdminLoginRequest { identifier: string; email: string; password: string }
export interface AdminLoginResponse { access_token?: string; user?: ConsoleUser; two_factor_required?: boolean; two_factor_setup_required?: boolean; challenge_token?: string; expires_at?: string; secret?: string; otpauth_uri?: string; qr_code?: string }

/** Profile endpoints; caller-owned DTO/query serialization is preserved. */
export function createProfileApi({ requestJson }: ResourceTransport) {
  return {
    adminLogin: (body: AdminLoginRequest) => requestJson<AdminLoginResponse>("/auth/admin-login", { method: 'POST', body: JSON.stringify(body) }),
    verifyTwoFactor: (body: { challenge_token: string; code: string }) => requestJson<AdminLoginResponse>("/auth/2fa/verify", { method: 'POST', body: JSON.stringify(body) }),
    twoFactorEnrollment: () => requestJson<{secret:string;otpauth_uri:string;qr_code:string}>("/auth/2fa/enrollment"),
    updateMe: (body: JsonObject) => requestJson<JsonValue>("/auth/me", { method: 'PATCH', body: JSON.stringify(body) }),
  };
}
