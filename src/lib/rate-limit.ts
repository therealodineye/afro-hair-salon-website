type Entry = { count: number; resetAt: number };
const store = new Map<string, Entry>();

// Prune stale entries every minute
setInterval(() => {
  const now = Date.now();
  store.forEach((entry, key) => {
    if (entry.resetAt < now) store.delete(key);
  });
}, 60_000);

/**
 * Simple in-memory rate limiter. Works for single-instance VPS deployments.
 * @returns allowed=true if the request is within the limit
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: limit - entry.count };
}

/** Extract the client IP from a Next.js request */
export function getIP(request: Request): string {
  const forwarded = (request.headers as Headers).get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return (request.headers as Headers).get("x-real-ip") ?? "unknown";
}
