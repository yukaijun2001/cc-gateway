/** Local deployment authentication. Secrets cross the Docker boundary through
 * stdin only; errors never contain response bodies, passwords or tokens. */
import { pathToFileURL } from 'node:url';

type Json = Record<string, unknown>;
export interface DeploymentCredentials {
  identifier: string; password?: string; totp?: string; accessToken?: string; challengeToken?: string;
}
export interface DeploymentAuthOptions {
  baseUrl?: string; fetchImpl?: typeof fetch; timeoutMs?: number;
}
export class DeploymentAuthError extends Error {
  constructor(readonly code: string, message: string, readonly challengeToken?: string) { super(message); this.name = 'DeploymentAuthError'; }
}
function options(input: DeploymentAuthOptions = {}) {
  return { baseUrl: String(input.baseUrl || 'http://127.0.0.1:3000').replace(/\/$/, ''), fetchImpl: input.fetchImpl || fetch, timeoutMs: input.timeoutMs || 15_000 };
}
function record(value: unknown): Json { return value && typeof value === 'object' && !Array.isArray(value) ? value as Json : {}; }
async function request(path: string, init: RequestInit, input: DeploymentAuthOptions) {
  const { baseUrl, fetchImpl, timeoutMs } = options(input);
  try {
    const response = await fetchImpl(baseUrl + path, { ...init, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
    const body = record(await response.json().catch(() => null));
    return { response, body };
  } catch {
    throw new DeploymentAuthError('gateway_unreachable', 'Gateway authentication endpoint is unreachable or timed out; check gateway readiness and logs.');
  }
}
function post(body: Json, token?: string): RequestInit {
  return { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) };
}
function auth(token: string): RequestInit { return { headers: { authorization: `Bearer ${token}` } }; }

export async function deploymentAdminLogin(credentials: DeploymentCredentials, input: DeploymentAuthOptions = {}): Promise<string> {
  if (credentials.accessToken) return credentials.accessToken;
  let challenge = credentials.challengeToken || '';
  if (!challenge) {
    if (!credentials.identifier || !credentials.password) throw new DeploymentAuthError('credentials_missing', 'Set ISSUER_BOOTSTRAP_ADMIN_ID and ISSUER_BOOTSTRAP_ADMIN_PASSWORD to the current platform administrator credentials.');
    const { response, body } = await request('/api/auth/admin-login', post({ identifier: credentials.identifier, password: credentials.password }), input);
    if (!response.ok) {
      if (response.status === 429) throw new DeploymentAuthError('login_rate_limited', 'Gateway login is temporarily rate limited; wait before retrying.');
      if ([400, 401, 403].includes(response.status)) throw new DeploymentAuthError('credentials_rejected', `Gateway rejected administrator login (HTTP ${response.status}). Set ISSUER_BOOTSTRAP_ADMIN_ID/PASSWORD to the current credentials; the initial secret does not reset an existing password.`);
      throw new DeploymentAuthError('login_unavailable', `Gateway administrator login returned HTTP ${response.status}; check gateway logs.`);
    }
    if (body.two_factor_setup_required === true) throw new DeploymentAuthError('totp_setup_required', 'Authenticator 2FA first binding is required. Open the Gateway administrator login page, scan the QR code and complete binding, then rerun deployment.');
    if (typeof body.access_token === 'string' && body.access_token) return body.access_token;
    if (typeof body.challenge_token !== 'string' || !body.challenge_token) throw new DeploymentAuthError('login_response_invalid', 'Gateway administrator login returned neither a session nor a supported 2FA challenge.');
    challenge = body.challenge_token;
  }
  if (!/^\d{6}$/.test(String(credentials.totp || '').trim())) throw new DeploymentAuthError('totp_required', 'Authenticator 2FA is enabled. Supply a fresh 6-digit code using ISSUER_BOOTSTRAP_ADMIN_TOTP, or run the installer in an interactive terminal.', challenge);
  const { response, body } = await request('/api/auth/2fa/verify', post({ challenge_token: challenge, code: credentials.totp!.trim() }), input);
  if (response.status === 429) throw new DeploymentAuthError('login_rate_limited', 'Gateway 2FA verification is temporarily rate limited; wait before retrying.');
  if (body.error === 'invalid_two_factor_challenge') throw new DeploymentAuthError('totp_challenge_expired', 'The Authenticator login challenge expired. Rerun login with a fresh 6-digit code.');
  if (!response.ok) {
    if ([400, 401].includes(response.status)) throw new DeploymentAuthError('totp_invalid', 'Authenticator code was rejected or expired. Enter the current 6-digit code; check the phone/server clock if it keeps failing.', challenge);
    throw new DeploymentAuthError('totp_unavailable', `Gateway 2FA verification returned HTTP ${response.status}; check gateway logs.`);
  }
  if (typeof body.access_token !== 'string' || !body.access_token) throw new DeploymentAuthError('totp_response_invalid', 'Gateway 2FA verification returned no session.');
  return body.access_token;
}

export async function readDeploymentIdentity(credentials: DeploymentCredentials, input: DeploymentAuthOptions = {}) {
  const accessToken = await deploymentAdminLogin(credentials, input);
  try {
    const identity = await request('/api/auth/me', auth(accessToken), input);
    if (!identity.response.ok || identity.body.role !== 'admin' || identity.body.status !== 'active') throw new DeploymentAuthError('administrator_session_required', 'Gateway requires an active platform administrator session; the supplied login cannot provision this instance.');
    const { response, body } = await request('/api/admin/license/status', auth(accessToken), input);
    if (!response.ok) throw new DeploymentAuthError('license_status_unavailable', `Gateway license status returned HTTP ${response.status}; no issuer credential was changed.`);
    if (typeof body.instanceId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.instanceId)) throw new DeploymentAuthError('license_instance_invalid', 'Gateway returned no valid license instance ID; no issuer credential was changed.');
    return { authenticated: true, accessToken, instanceId: body.instanceId, ok: body.ok === true, status: body.status };
  } catch (error) {
    if (!credentials.accessToken) await logoutDeployment(accessToken, input).catch(() => {});
    throw error;
  }
}

export async function activateDeploymentLicense(accessToken: string, activationCode: string, input: DeploymentAuthOptions = {}) {
  if (!accessToken || !activationCode) throw new DeploymentAuthError('activation_input_missing', 'A verified deployment session and activation code are required.');
  const activated = await request('/api/admin/license/online', post({ authorization_code: activationCode }, accessToken), input);
  if ([401, 403].includes(activated.response.status)) throw new DeploymentAuthError('deployment_session_expired', 'The verified deployment administrator session expired or was revoked. Rerun deployment and complete Authenticator verification again.');
  const status = await request('/api/admin/license/status', auth(accessToken), input);
  if (!status.response.ok) throw new DeploymentAuthError('license_status_unavailable', `Gateway license status returned HTTP ${status.response.status}; existing credentials were retained.`);
  const rawCode = activated.body.code || activated.body.error;
  const code = typeof rawCode === 'string' && /^[a-z][a-z0-9_]{0,99}$/i.test(rawCode) ? rawCode : null;
  return { activation: activated.response.ok, activation_code: code, activation_error: code,
    ok: status.body.ok === true, status: status.body.status, accessAllowed: record(status.body.access).allowed === true };
}

export async function logoutDeployment(accessToken: string, input: DeploymentAuthOptions = {}) {
  if (!accessToken) return;
  const { response, body } = await request('/api/auth/logout', post({}, accessToken), input);
  if (response.status !== 401 && (!response.ok || body.ok !== true)) throw new DeploymentAuthError('logout_failed', 'Deployment session cleanup failed; it will expire under the normal session policy.');
}

/** NUL-separated input preserves quotes, whitespace and embedded newlines in
 * passwords. Output is consumed by the installer, never written to its log. */
export async function runDeploymentAuth(mode = 'identity', input: DeploymentAuthOptions = {}) {
  let raw = ''; for await (const chunk of process.stdin) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 65_536) throw new DeploymentAuthError('input_too_large', 'Deployment authentication input is too large.');
  }
  const [identifier = '', password = '', totp = '', accessToken = '', challengeToken = '', activationCode = ''] = raw.split('\0');
  if (mode === 'identity') return readDeploymentIdentity({ identifier, password, totp, accessToken, challengeToken }, input);
  if (mode === 'activate') return activateDeploymentLicense(accessToken, activationCode, input);
  if (mode === 'logout') { await logoutDeployment(accessToken, input); return { ok: true }; }
  throw new DeploymentAuthError('unknown_action', 'Unknown deployment authentication action.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runDeploymentAuth(process.argv[2], { baseUrl: process.env.DEPLOYMENT_GATEWAY_URL }).then(result => process.stdout.write(JSON.stringify(result))).catch(error => {
    const cause = error instanceof DeploymentAuthError ? error : new DeploymentAuthError('deployment_auth_failed', 'Gateway deployment authentication failed; check gateway readiness and authentication configuration.');
    process.stdout.write(JSON.stringify({ authenticated: false, code: cause.code, message: cause.message, ...(cause.challengeToken ? { challenge_token: cause.challengeToken } : {}) }));
    process.exitCode = 1;
  });
}
