import { env } from '../config/env';

interface AttemptRecord {
  count: number;
  resetAt: number;
}

export class LoginRateLimiter {
  private readonly records = new Map<string, AttemptRecord>();

  check(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const record = this.records.get(key);
    if (!record || record.resetAt <= now) {
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (record.count >= env.authMaxFailedAttempts) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((record.resetAt - now) / 1000)),
      };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  recordFailure(key: string): void {
    const now = Date.now();
    const record = this.records.get(key);
    if (!record || record.resetAt <= now) {
      this.records.set(key, { count: 1, resetAt: now + env.authWindowMs });
      return;
    }
    record.count += 1;
  }

  clear(key: string): void {
    this.records.delete(key);
  }
}
