import { consoleApi } from './client.ts';
import { consoleRouteReads } from './console-read-paths.ts';

// Live monitoring reads are expensive to produce and stale within seconds; their
// pages load them when opened.
const SKIPPED = /^\/admin\/(?:network-quality|host-metrics|system-monitor\/|system\/)/;
const START_DELAY_MS = 8000;
const GAP_MS = 300;

/**
 * Warms the primary read of the other console routes in the background. It must
 * not compete with the page being looked at: without HTTP/2 the browser has six
 * connections per host and one is held by the live-update stream. So it starts
 * well after load, waits for idle time before each request, and runs one request
 * at a time.
 */
export function prefetchConsoleRoutes(routes: string[]): () => void {
  let stopped = false;
  const controller = new AbortController();
  const queue = [...new Set(routes.flatMap(route => (consoleRouteReads[route] ?? []).slice(0, 1)))].filter(path => !SKIPPED.test(path));
  let next = 0;
  const idle = () => new Promise<void>(resolve => {
    const schedule = (globalThis as { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    if (schedule) schedule(() => resolve(), { timeout: 2000 }); else setTimeout(resolve, 200);
  });
  const run = async () => {
    while (!stopped && next < queue.length) {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      await idle();
      if (stopped) return;
      const path = queue[next++]!;
      if (consoleApi.getCached(path)) continue;
      try { await consoleApi.requestJson(path, { priority: 'low', signal: controller.signal }); }
      catch { /* Each page retains its authorized GET and retry controls. */ }
      if (!stopped) await new Promise(resolve => setTimeout(resolve, GAP_MS));
    }
  };
  const timer = setTimeout(() => { void run(); }, START_DELAY_MS);
  return () => { stopped = true; clearTimeout(timer); controller.abort(); };
}
