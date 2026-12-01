import { prisma } from "./prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { RateLimitOptions, RateLimitResult } from "./rate-limit";

type Database = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;
let lastCleanup = 0;

/** One atomic PostgreSQL upsert, shared across processes and server restarts. */
export async function consumeRateLimit(key: string, { limit, windowSeconds }: RateLimitOptions, db: Database = prisma): Promise<RateLimitResult> {
  if (!/^[a-f0-9]{64}$/.test(key) || !Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowSeconds) || windowSeconds < 1) throw new Error("Invalid rate-limit options.");
  const rows = await db.$queryRaw<{ count: number; retryAfterSeconds: number }[]>`
    INSERT INTO "SecurityRateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + ${windowSeconds} * INTERVAL '1 second')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "SecurityRateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN 1 ELSE LEAST("SecurityRateLimit"."count" + 1, ${limit + 1}) END,
      "resetAt" = CASE WHEN "SecurityRateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN CURRENT_TIMESTAMP + ${windowSeconds} * INTERVAL '1 second' ELSE "SecurityRateLimit"."resetAt" END
    RETURNING "count", GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("resetAt" - CURRENT_TIMESTAMP))))::int AS "retryAfterSeconds"
  `;
  const bucket = rows[0];
  if (!bucket) throw new Error("Rate-limit storage returned no result.");
  const allowed = bucket.count <= limit;
  if (db === prisma && Date.now() - lastCleanup > 60_000) {
    lastCleanup = Date.now();
    // Bound each cleanup so attacker-created expired keys cannot stall a request.
    await db.$executeRaw`DELETE FROM "SecurityRateLimit" WHERE "key" IN (SELECT "key" FROM "SecurityRateLimit" WHERE "resetAt" <= CURRENT_TIMESTAMP LIMIT 1000)`;
  }
  return { allowed, remaining: Math.max(0, limit - bucket.count), retryAfterSeconds: allowed ? 0 : bucket.retryAfterSeconds };
}
