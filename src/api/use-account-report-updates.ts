import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { consoleApi } from './client.ts';
import { accountReportEvents } from './account-report-events.ts';

export function useConsoleIdentityRevision(): number {
  return useSyncExternalStore(consoleApi.subscribeIdentity, consoleApi.getIdentityRevision, consoleApi.getIdentityRevision);
}

/** Coalesce report notifications without turning every render into a reconnect. */
export function useAccountReportUpdates(scope: string, enabled: boolean, refresh: () => void | Promise<unknown>): void {
  const revision = useConsoleIdentityRevision();
  const callback = useRef(refresh);
  useLayoutEffect(() => { callback.current = refresh; });
  useEffect(() => {
    if (!enabled) return;
    let disposed = false, running = false, queued = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const run = async () => {
      timer = null;
      if (disposed || document.visibilityState === 'hidden') return;
      if (running) { queued = true; return; }
      running = true;
      try { await callback.current(); }
      catch { /* The view retains its last data and reports GET failures itself. */ }
      finally {
        running = false;
        if (queued && !disposed) { queued = false; timer = setTimeout(() => void run(), 300); }
      }
    };
    const unsubscribe = accountReportEvents.subscribe(() => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => void run(), 300);
    });
    return () => { disposed = true; unsubscribe(); if (timer !== null) clearTimeout(timer); };
  }, [scope, enabled, revision]);
}
