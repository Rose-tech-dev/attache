import { createHash } from "node:crypto";
import { isIP } from "node:net";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  storageUnavailable?: boolean;
}
export type RateLimitOptions = { limit: number; windowSeconds: number };

export function rateLimitKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export async function checkRateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult> {
  try {
    const { consumeRateLimit } = await import("./rate-limit-store");
    return await consumeRateLimit(rateLimitKey(key), options);
  } catch {
    // A storage outage must not silently turn off password-guessing limits.
    console.error("Rate-limit storage unavailable; request denied.");
    return { allowed: false, remaining: 0, retryAfterSeconds: 60, storageUnavailable: true };
  }
}

/** Only trust a single-IP header overwritten by an explicitly configured proxy. */
export function getClientIp(headers: Headers): string {
  const header = process.env.RATE_LIMIT_TRUSTED_IP_HEADER?.toLowerCase();
  if (!header || !["x-real-ip", "x-forwarded-for", "cf-connecting-ip"].includes(header)) return "unattributed";
  const value = headers.get(header)?.trim();
  const family = value ? isIP(value) : 0;
  if (!value || !family) return "unattributed";
  return family === 6 ? new URL("http://[" + value + "]/").hostname.slice(1, -1) : value;
}
