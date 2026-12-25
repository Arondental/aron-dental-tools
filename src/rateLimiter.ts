/**
 * Cross-isolate rate limiter backed by a SQLite Durable Object.
 * One object per client IP keeps counters consistent across Worker isolates.
 */
export class RateLimiter {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
    this.state.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS buckets (name TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)"
    );
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const name = url.searchParams.get("bucket") === "seo" ? "seo" : "general";
    const limit = name === "seo" ? 10 : 60;
    const windowMs = 60_000;
    const now = Date.now();

    const row = this.state.storage.sql
      .exec<{ count: number; reset_at: number }>("SELECT count, reset_at FROM buckets WHERE name = ?", name)
      .toArray()[0];

    let allowed = true;
    let count = 1;
    let resetAt = now + windowMs;
    if (!row || now >= row.reset_at) {
      this.state.storage.sql.exec(
        "INSERT INTO buckets (name, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(name) DO UPDATE SET count = 1, reset_at = excluded.reset_at",
        name,
        resetAt
      );
    } else {
      resetAt = row.reset_at;
      if (row.count >= limit) {
        allowed = false;
        count = row.count;
      } else {
        count = row.count + 1;
        this.state.storage.sql.exec("UPDATE buckets SET count = ? WHERE name = ?", count, name);
      }
    }

    return Response.json({
      allowed,
      limit,
      remaining: Math.max(0, limit - count),
      retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    });
  }
}


/**
 * Rate-limit key for a client address. IPv4 uses the full address.
 * IPv6 uses the /64 prefix, because clients commonly rotate the lower 64 bits.
 */
export function rateLimitKey(ip: string): string {
  const raw = (ip || "unknown").trim().toLowerCase();
  if (!raw.includes(":")) return raw;
  const mapped = raw.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  const [head, tail] = raw.split("::");
  const headParts = head ? head.split(":") : [];
  const tailParts = raw.includes("::") ? (tail ? tail.split(":") : []) : [];
  const parts = raw.includes("::")
    ? [...headParts, ...Array(Math.max(0, 8 - headParts.length - tailParts.length)).fill("0"), ...tailParts]
    : raw.split(":");
  return parts.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, "") || "0").join(":") + "::/64";
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

export async function checkDurableRateLimit(
  ns: DurableObjectNamespace,
  clientIp: string,
  bucket: "general" | "seo"
): Promise<RateLimitResult> {
  const id = ns.idFromName("client:" + rateLimitKey(clientIp));
  const stub = ns.get(id);
  const res = await stub.fetch("https://rate-limiter.internal/check?bucket=" + bucket);
  return (await res.json()) as RateLimitResult;
}
