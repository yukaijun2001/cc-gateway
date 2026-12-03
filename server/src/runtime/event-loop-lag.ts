// Event-loop stall detector. A blocked main thread delays every timer and socket
// callback, so outbound calls with short timeouts (for example the license
// revocation check) fail even though the remote side is healthy. Logging such
// stalls makes that root cause visible in the container logs.
import { monitorEventLoopDelay } from 'node:perf_hooks';

export function startEventLoopLagMonitor({ thresholdMs = 1000, intervalMs = 5000 } = {}) {
  const histogram = monitorEventLoopDelay({ resolution: 20 });
  histogram.enable();
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    // Timer drift catches a single long stall even when the histogram resolution misses it.
    const drift = Math.max(0, now - last - intervalMs);
    last = now;
    const maxMs = Math.max(histogram.max / 1e6, drift);
    if (maxMs >= thresholdMs) {
      console.warn(JSON.stringify({ timestamp: new Date().toISOString(), level: 'warn', event: 'event_loop_lag',
        max_ms: Math.round(maxMs), p99_ms: Math.round(histogram.percentile(99) / 1e6), mean_ms: Math.round(histogram.mean / 1e6), window_ms: intervalMs }));
    }
    histogram.reset();
  }, intervalMs);
  timer.unref();
  return () => { clearInterval(timer); histogram.disable(); };
}
