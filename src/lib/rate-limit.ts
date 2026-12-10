import "server-only";

/**
 * Tiny in-memory, per-IP rate limiter for the AI routes.
 * Good enough for a single server or a personal deployment. For a public
 * multi-instance deployment, put auth or a shared store (Redis) in front.
 */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = Number(process.env.QUOTABLE_RATE_LIMIT_PER_HOUR ?? 60);

const hits = new Map<string, number[]>();

export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export function rateLimit(request: Request, bucket: string): { ok: boolean; retryAfter: number } {
  if (!Number.isFinite(LIMIT) || LIMIT <= 0) return { ok: true, retryAfter: 0 };
  const key = `${bucket}:${clientIp(request)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return { ok: false, retryAfter: Math.ceil((WINDOW_MS - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}
