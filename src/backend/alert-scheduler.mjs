import { evaluateAlertRules } from "./monitoring-api.mjs";

const DEFAULT_INTERVAL_MS = 10_000;

function interval(value, fallback = DEFAULT_INTERVAL_MS) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.max(10, Math.trunc(parsed)) : fallback;
}

/**
 * One gateway worker evaluates rules without a console page being open.
 * Schedule after completion so a slow webhook cannot overlap the next tick.
 * Failed deliveries stay persisted for the existing explicit retry action;
 * this loop deliberately does not implement automatic delivery retries.
 */
export function startAlertScheduler({
  store,
  env = process.env,
  intervalMs = env.ALERT_EVALUATION_INTERVAL_MS,
  firstDelayMs,
  log = () => {},
  evaluate = evaluateAlertRules,
} = {}) {
  const enabled = !["false", "0", "off", "no"].includes(String(env.ALERT_EVALUATION_ENABLED ?? "true").trim().toLowerCase());
  const period = interval(intervalMs);
  let timer = null;
  let pending = null;
  let stopped = false;

  function tick() {
    if (stopped || !enabled) return Promise.resolve({ skipped: true });
    if (pending) return pending;
    pending = Promise.resolve().then(() => evaluate(store)).then((rules) => ({ ok: true, evaluated: rules.length })).catch(() => {
      // Do not expose database messages or encrypted channel URLs in logs.
      try { log({ event: "alert_evaluation_failed", level: "error", error: "alert_evaluation_failed" }); } catch {}
      return { ok: false, error: "alert_evaluation_failed" };
    }).finally(() => { pending = null; });
    return pending;
  }

  function schedule(delay) {
    if (stopped || !enabled) return;
    timer = setTimeout(async () => {
      timer = null;
      await tick();
      schedule(period);
    }, delay);
    timer.unref?.();
  }

  schedule(interval(firstDelayMs, period));
  return {
    enabled,
    intervalMs: period,
    tick,
    async stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      timer = null;
      // The caller can drain a bounded in-flight webhook before closing storage.
      if (pending) await pending;
    },
  };
}
