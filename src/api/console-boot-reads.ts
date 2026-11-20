import { consoleApi } from './client.ts';
import { consoleRouteReads } from './console-read-paths.ts';
import { defaultAccountListPath } from '../pages/accounts/account-list-query.ts';

/**
 * Reads the page at the current URL will issue first, started at boot in
 * parallel with the session check instead of after the page code has loaded
 * and mounted (one to two round trips earlier). The page takes the responses
 * over through consoleApi's one-shot handoff; unused ones expire after 10s.
 * Only the primary read of each route, so this never fans out across routes.
 */
const bootReads: Record<string, readonly string[]> = {
  // List + today summary decide when the page shows data; the rest stay with the page.
  '/admin/accounts': ['/admin/oauth-accounts/today-summary'],
};
let started = false;

export function startBootReads(pathname = globalThis.location?.pathname ?? ''): void {
  if (started) return;
  started = true;
  const route = pathname.replace(/\/+$/, '') || '/';
  const paths = route === '/admin/accounts'
    ? [defaultAccountListPath(), ...bootReads[route]!]
    : (consoleRouteReads[route] ?? []).slice(0, 1);
  for (const path of paths) consoleApi.primeRead(path);
}
