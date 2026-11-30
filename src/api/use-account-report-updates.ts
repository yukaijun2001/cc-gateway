import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { consoleApi } from './client.ts';
import { accountReportEvents } from './account-report-events.ts';

export function useConsoleIdentityRevision(): number {
  return useSyncExternalStore(consoleApi.subscribeIdentity, consoleApi.getIdentityRevision, consoleApi.getIdentityRevision);
}

// A report update makes the page re-read its views, and those reads may trigger the
// next report recompute on the server, which notifies again. Under steady
// traffic that loop re-read the account pool every ~2s and kept the server busy.
// Notifications are therefore applied at most once per window.
export const REPORT_REFRESH_MIN_GAP_MS = 15_000;

/** Coalesce report notifications without turning every render into a reconnect. */
export function useAccountReportUpdates(scope: string, enabled: boolean, refresh: () => void | Promise<unknown>): void {
  const revision = useConsoleIdentityRevision();
  const callback = useRef(refresh);
  useLayoutEffect(() => { callback.current = refresh; });
  useEffect(() => {
    if (!enabled) return;
    let disposed = false, running = false, queued = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastRun = 0;
    const run = async () => {
      timer = null;
      if (disposed || document.visibilityState === 'hidden') return;
      if (running) { queued = true; return; }
      running = true;
      lastRun = Date.now();
      try { await callback.current(); }
      catch { /* The view retains its last data and reports GET failures itself. */ }
      finally {
        running = false;
        if (queued && !disposed) { queued = false; schedule(); }
      }
    };
    const schedule = () => {
      if (timer !== null) return;
      timer = setTimeout(() => void run(), Math.max(300, lastRun + REPORT_REFRESH_MIN_GAP_MS - Date.now()));
    };
    const unsubscribe = accountReportEvents.subscribe(schedule);
    return () => { disposed = true; unsubscribe(); if (timer !== null) clearTimeout(timer); };
  }, [scope, enabled, revision]);
}
