import { readClaudeObservation } from "./claude-onboarding.mjs";

const DEFAULT_INTERVAL_MS = 10 * 60 * 1000;
const DEFAULT_CONCURRENCY = 3;
const ELIGIBLE_STATUS = new Set(["active", "cooldown", "exhausted", "error"]);

function positive(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function eligible(account) {
  return Boolean(account)
    && !account.deleted_at
    && !account.archived_at
    && Boolean(account.access_token_enc)
    && ELIGIBLE_STATUS.has(String(account.status ?? "active"));
}

/**
 * The account card renders Anthropic's own plan-quota percentages
 * (`stats.claude_utilization.five_hour/seven_day/...`), which only ever change
 * when the upstream usage snapshot is re-read. Without this loop the snapshot
 * keeps the timestamp from import time, so every bar stays at whatever the
 * first read reported.
 */
export function startUsageRefreshScheduler({ store, intervalMs = DEFAULT_INTERVAL_MS, concurrency = DEFAULT_CONCURRENCY, log = () => {}, firstDelayMs } = {}) {
  const period = positive(intervalMs, DEFAULT_INTERVAL_MS);
  const limit = Math.max(1, Math.trunc(positive(concurrency, DEFAULT_CONCURRENCY)));
  const running = new Set();
  let timer = null;
  let stopped = false;

  async function refreshAccount(account) {
    if (running.has(account.id)) return { id: account.id, skipped: true };
    running.add(account.id);
    try {
      await readClaudeObservation({ store, account, kind: "usage" });
      return { id: account.id, ok: true };
    } catch (cause) {
      // A revoked or expired credential must not stop the loop for the rest of
      // the pool; record it on the account and move on.
      try {
        await store.update("oauthAccounts", account.id, (value) => ({ ...value, last_usage_error: String(cause?.message || "usage_refresh_failed") }));
      } catch {}
      return { id: account.id, ok: false, error: String(cause?.message || "usage_refresh_failed") };
    } finally {
      running.delete(account.id);
    }
  }

  async function tick() {
    if (stopped) return { refreshed: 0, failed: 0 };
    let accounts = [];
    try {
      accounts = (await store.collection("oauthAccounts")).filter(eligible);
    } catch {
      return { refreshed: 0, failed: 0 };
    }
    const now = Date.now();
    const due = accounts.filter((account) => {
      const stamp = Date.parse(account.usage_updated_at || account.stats?.claude_utilization_updated_at || 0);
      return !Number.isFinite(stamp) || now - stamp >= period * 0.9;
    });
    let refreshed = 0;
    let failed = 0;
    for (let index = 0; index < due.length; index += limit) {
      const batch = due.slice(index, index + limit);
      const results = await Promise.all(batch.map((account) => refreshAccount(account)));
      for (const result of results) {
        if (result.ok) refreshed += 1;
        else if (!result.skipped) failed += 1;
      }
      if (stopped) break;
    }
    if (refreshed || failed) log({ event: "usage_refresh", refreshed, failed, accounts: accounts.length });
    return { refreshed, failed };
  }

  function schedule(delay) {
    if (stopped) return;
    timer = setTimeout(async () => {
      try {
        await tick();
      } catch {}
      schedule(period);
    }, delay);
    if (typeof timer.unref === "function") timer.unref();
  }

  schedule(positive(firstDelayMs, period));
  return {
    tick,
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
