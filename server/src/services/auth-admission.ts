import { createHash } from 'node:crypto';

interface AdmissionCache {
  incrementWindow?(key: string, windowMs: number): Promise<{ count: number; ttlMs: number }>;
}
interface Window { count: number; expires: number }

/** Bounds password work before bcrypt, across IPs, endpoints and replicas.
 * Production uses Redis atomic counters; development uses a bounded map. */
export class AuthAdmission {
  private readonly windows = new Map<string, Window>();
  constructor(private readonly cache: AdmissionCache, private readonly production: boolean) {}

  private async increment(key: string, windowMs: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        this.cache.incrementWindow!(key, windowMs),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Authentication counter timed out')), 1500); }),
      ]);
    } finally { if (timer) clearTimeout(timer); }
  }

  async admit(ip: string, action: string, identifier: unknown, now = Date.now()): Promise<number | null> {
    const kind = action.includes('login') || action.includes('2fa') ? 'login' : action.includes('register') ? 'register' : 'email';
    const identity = typeof identifier === 'string' ? identifier.trim().toLowerCase().slice(0, 254) : '';
    const buckets = [
      { key: `ip:${kind}:${ip}`, limit: kind === 'register' ? 10 : 30, ms: 60_000 },
      ...(identity ? [{ key: `identity:${kind}:${identity}`, limit: 10, ms: 300_000 }] : []),
    ];
    if (!this.cache.incrementWindow && this.production) throw Object.assign(new Error('Authentication protection is unavailable'), { statusCode: 503 });
    for (const [key, value] of this.windows) if (value.expires <= now) this.windows.delete(key);
    let retry = 0;
    for (const bucket of buckets) {
      const key = 'auth-admission:' + createHash('sha256').update(bucket.key).digest('hex');
      let count, ttlMs;
      if (this.cache.incrementWindow) ({ count, ttlMs } = await this.increment(key, bucket.ms));
      else {
        if (!this.windows.has(key) && this.windows.size >= 10_000) return 60;
        const previous = this.windows.get(key);
        const current = previous && previous.expires > now ? previous : { count: 0, expires: now + bucket.ms };
        current.count += 1;
        this.windows.set(key, current);
        count = current.count; ttlMs = current.expires - now;
      }
      if (count > bucket.limit) retry = Math.max(retry, Math.max(1, Math.ceil(ttlMs / 1000)));
    }
    return retry || null;
  }
}
