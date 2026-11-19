import { consoleApi } from './client.ts';
import { consoleRouteReads } from './console-read-paths.ts';

export function prefetchConsoleRoutes(routes: string[]): () => void {
  let stopped = false;
  const controller = new AbortController();
  const queue = [...new Set(routes.flatMap(route => consoleRouteReads[route] ?? []))];
  let next = 0;
  const run = async () => {
    while (!stopped && next < queue.length) {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const path = queue[next++]!;
      if (consoleApi.getCached(path)) continue;
      try { await consoleApi.requestJson(path, { priority: 'low', signal: controller.signal }); }
      catch { /* Each page retains its authorized GET and retry controls. */ }
      if (!stopped) await new Promise(resolve => setTimeout(resolve, 50));
    }
  };
  const timer = setTimeout(() => { void run(); void run(); }, 1500);
  return () => { stopped = true; clearTimeout(timer); controller.abort(); };
}
