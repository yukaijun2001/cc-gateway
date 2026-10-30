import type { BackendRepository } from '../services/backend-contracts.js';
import type { SecretEnvironment } from './secrets.js';

export type LicenseEnvironment = SecretEnvironment;
export type LicenseStore = Pick<BackendRepository, 'collection' | 'transact'>;

/** Persisted legacy fields are intentionally unknown: read-time validation must
 * remain in the existing verifier/public projection, not in a type assertion. */
export interface LicenseConfiguration {
  public_key: unknown;
  issuer: unknown;
  audience: unknown;
  server_url: unknown;
  timeout_ms: unknown;
  clock_skew_sec: unknown;
  api_key: string;
  api_key_configured: boolean;
  credentials_readable: boolean;
  source: 'environment' | 'database';
  locked?: boolean;
  updated_at: unknown;
  record_snapshot: string | null;
}
export interface LicenseVerifierConfiguration {
  mode: string;
  publicKey: unknown;
  issuer: unknown;
  audience: unknown;
  serverUrl: unknown;
  apiKey: string;
  timeoutMs: unknown;
  clockSkewSec: unknown;
}
export interface EnvironmentLicenseConfiguration extends LicenseVerifierConfiguration {
  publicKey: string;
  issuer: string;
  audience: string;
  serverUrl: string;
  timeoutMs: number;
  clockSkewSec: number;
}
export interface ResolvedLicenseConfiguration extends LicenseVerifierConfiguration {
  source: 'environment' | 'database';
  credentialsReadable: boolean;
  recordSnapshot: string | null;
  revision: string;
}
/** Verification failure can include verified claims for expired/not-yet-valid
 * signatures. Only the adapter's ok flag grants access. */
export interface LicenseVerification {
  ok: boolean;
  status: string;
  code?: string | null;
  claims?: Record<string, unknown>;
  keyId?: string | null;
  algorithm?: string;
  expires_at?: string | null;
  error?: string;
  http_status?: number | null;
  signed_license?: string;
  refresh_token?: string;
}
export interface RevocationStatus {
  ok: boolean;
  status: string;
  code: string | null;
  reason: string;
  expires_at?: unknown;
}
