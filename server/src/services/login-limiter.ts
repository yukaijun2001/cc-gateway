import { createHash } from "node:crypto";
interface Failure { count: number; window_started: number; locked_until: number; }
export class LoginLimiter {
  private readonly failures = new Map<string, Failure>();
  constructor(private readonly options: { windowMs: number; maximumFailures: number; lockMs: number }) {}
  key(ip: string, kind: string, identifier: unknown): string {
    return createHash("sha256").update(`${ip}\0${kind}\0${String(identifier || "").trim().toLowerCase()}`).digest("hex");
  }
  retryAfter(key: string, now = Date.now()): number | null {
    const state = this.failures.get(key);
    if (!state) return null;
    if (state.locked_until > now) return Math.max(1, Math.ceil((state.locked_until - now) / 1000));
    if (state.window_started + this.options.windowMs <= now) this.failures.delete(key);
    return null;
  }
  fail(key: string, now = Date.now()): number | null {
    // Rotating identifiers must not retain an unbounded set of expired rows.
    if (this.failures.size >= 10_000) {
      for (const [id, value] of this.failures) if (value.locked_until <= now && value.window_started + this.options.windowMs <= now) this.failures.delete(id);
      if (!this.failures.has(key) && this.failures.size >= 10_000) return Math.max(1, Math.ceil(this.options.lockMs / 1000));
    }
    const previous = this.failures.get(key);
    const state = !previous || previous.window_started + this.options.windowMs <= now
      ? { count: 0, window_started: now, locked_until: 0 } : previous;
    state.count += 1;
    if (state.count >= this.options.maximumFailures) state.locked_until = now + this.options.lockMs;
    this.failures.set(key, state);
    return state.locked_until > now ? Math.max(1, Math.ceil((state.locked_until - now) / 1000)) : null;
  }
  clear(key: string): void { this.failures.delete(key); }
}
