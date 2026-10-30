import type { ResourceTransport } from './resource-transport.ts';
export interface LicenseStatus {
  ok?: boolean; status?: string; code?: string | null; error?: string | null; mode?: string;
  instanceId?: string; licenseType?: string; licenseVersion?: string | null;
  counts?: { users?: number; accounts?: number }; limits?: { users?: number | null; accounts?: number | null };
  gatewayReload?: { ok?: boolean; required?: boolean; applied?: boolean };
  [field: string]: unknown;
}
export interface LicenseConfiguration {
  public_key: string; issuer: string; audience: string; server_url: string;
  api_key?: string; clear_api_key?: boolean; timeout_ms: number; clock_skew_sec: number;
  source?: 'environment' | 'database'; api_key_configured?: boolean; credentials_readable?: boolean; verifier_configured?: boolean; locked?: boolean; warnings?: string[]; updated_at?: string | null;
  [field: string]: unknown;
}
export function createLicenseApi({ requestJson }: ResourceTransport) {
  return {
    status: () => requestJson<LicenseStatus>('/admin/license/status'),
    refresh: () => requestJson<LicenseStatus>('/admin/license/refresh', { method: 'POST' }),
    offline: (body: { signed_license?: string; license_code?: string }) => requestJson<LicenseStatus>('/admin/license/offline', { method: 'POST', body: JSON.stringify(body) }),
    online: (body: { authorization_code: string; license_server_url?: string }) => requestJson<LicenseStatus>('/admin/license/online', { method: 'POST', body: JSON.stringify(body) }),
    configuration: () => requestJson<LicenseConfiguration>('/admin/license/config'),
    updateConfiguration: (body: LicenseConfiguration) => requestJson<LicenseConfiguration>('/admin/license/config', { method: 'PUT', body: JSON.stringify(body) }),
  };
}
