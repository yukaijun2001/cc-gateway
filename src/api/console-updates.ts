import { consoleApi } from './client.ts';
import { createAccountReportEvents } from './account-report-events.ts';

const updates = createAccountReportEvents(consoleApi, '/me/console-events', 'console-update');
const listeners = new Set<() => void>();
let sequence = 0;
const notify = () => { sequence++; for (const listener of listeners) listener(); };
consoleApi.subscribeIdentity(notify);

export function subscribeConsoleUpdates(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const consoleUpdateRevision = () => sequence;

export function connectConsoleUpdates(revalidate: () => Promise<unknown>): () => void {
  let stopped = false, running = false, queued = false;
  let validatedAt = 0, notifiedAt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const refresh = async () => {
    timer = null;
    if (stopped) return;
    if (running) { queued = true; return; }
    running = true;
    try {
      if (Date.now() - validatedAt >= 30_000) { await revalidate(); validatedAt = Date.now(); }
      else await consoleApi.hydrateConsole();
    } catch { /* The authorized read owns its visible error and retry. */ }
    finally {
      if (!stopped) notify();
      running = false;
      if (queued && !stopped) { queued = false; timer = setTimeout(() => void refresh(), 500); }
    }
  };
  // Server-pushed updates refresh the open views at most every 15s: each refresh
  // re-reads the views, which can trigger the next snapshot and notify again.
  const unsubscribe = updates.subscribe(() => {
    if (timer !== null) return;
    timer = setTimeout(() => { notifiedAt = Date.now(); void refresh(); }, Math.max(500, notifiedAt + 15_000 - Date.now()));
  });
  const visible = () => { if (document.visibilityState !== 'hidden') { validatedAt = 0; void refresh(); } };
  document.addEventListener('visibilitychange', visible);
  // The layout connects right after loadMe() validated the session and loaded the
  // bootstrap, so the first revalidation is due in 30s, not immediately.
  validatedAt = Date.now();
  return () => { stopped = true; unsubscribe(); if (timer !== null) clearTimeout(timer); document.removeEventListener('visibilitychange', visible); };
}
