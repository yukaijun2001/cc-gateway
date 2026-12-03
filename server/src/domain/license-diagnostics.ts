// Diagnostics for fail-closed license checks. Logging only: the access decision
// is never changed here. No credentials, keys or response bodies are logged.
const errorCode = (cause: unknown) => {
  if (!cause || typeof cause !== 'object') return cause === undefined ? undefined : String(cause).slice(0, 120);
  const value = cause as { code?: unknown; name?: unknown; message?: unknown };
  return String(value.code || value.name || value.message || 'error').slice(0, 120);
};

/** A thrown error from checkLicenseAccess at a request entry point. */
export function logLicenseAccessCheckFailed(site: string, cause: unknown) {
  console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: 'error', event: 'license_access_check_failed', site, code: errorCode(cause) }));
}

/** The online revocation check could not be completed (timeout, HTTP error, bad body). */
export function logLicenseRevocationUnavailable(detail: { stage: string; status?: number | null; error?: unknown; elapsedMs?: number; timeoutMs?: number }) {
  console.warn(JSON.stringify({ timestamp: new Date().toISOString(), level: 'warn', event: 'license_revocation_unavailable', stage: detail.stage,
    http_status: detail.status ?? null, code: errorCode(detail.error), elapsed_ms: detail.elapsedMs, timeout_ms: detail.timeoutMs }));
}
