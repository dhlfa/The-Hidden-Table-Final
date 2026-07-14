/**
 * Lightweight client-side rate limiter to discourage rapid repeated AI requests
 * (e.g. mashing "Kocok Kartu" or "Tanya Lagi"). This is a UX safeguard only — it
 * does not replace server-side rate limiting, which the Apps Script backend is
 * responsible for.
 */
const timestampsByKey = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const timestamps = (timestampsByKey.get(key) ?? []).filter((t) => now - t < windowMs);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    timestampsByKey.set(key, timestamps);
    return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
  }

  timestamps.push(now);
  timestampsByKey.set(key, timestamps);
  return { allowed: true, retryAfterMs: 0 };
}
