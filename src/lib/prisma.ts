import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getDatabaseConnectionString } from "@/lib/database-connection";

declare global {
  var __prisma: ReturnType<typeof createPrismaClient> | undefined;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createPrismaClient() {
  const pool = new Pool({
    connectionString: getDatabaseConnectionString(),
    // Kept small deliberately: opening many connections at once is exactly
    // what makes a flaky database/proxy shed them. A small pool forces
    // queries to queue and reuse a few stable connections instead of
    // racing to open a burst of new ones.
    max: 5,
    // Recycle idle pool connections proactively. Without this, a connection
    // that sits idle can be closed by the database/proxy out from under the
    // pool; the next query to grab that "healthy-looking" client then fails
    // with a P1017 ConnectionClosed error instead of just getting a fresh
    // connection. Keeping idle connections short-lived avoids that class of
    // error entirely — the pool simply reconnects before anyone notices.
    idleTimeoutMillis: 10_000,
  });

  // node-postgres requires an 'error' listener on the pool: an idle client
  // that errors (e.g. the remote end resets the connection) emits 'error',
  // and with no listener that's an unhandled event on an EventEmitter —
  // depending on how it surfaces, that can leave the pool's internal state
  // inconsistent instead of cleanly evicting and replacing the dead client,
  // which is what caused every request to fail with P1017 for the rest of
  // the process's life after a connection-reset burst, until a full
  // restart. Logging and swallowing it here lets pg's own pool recover
  // normally instead.
  pool.on("error", (error) => {
    console.error("Postgres pool error (recovered):", error.message);
  });

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });

  // idleTimeoutMillis above is best-effort: it races the database/proxy's
  // own idle-connection cleanup and doesn't always win, so a pooled
  // connection can still occasionally be handed out already-dead. That
  // surfaces as P1017 ConnectionClosed *before* any query reached the
  // database (the failure happens acquiring/using the stale connection,
  // not mid-query) — so retrying is safe even for writes: the failed
  // attempt never touched the database. Retries a couple of times with a
  // short, growing delay, since under a burst more than one pooled
  // connection can be dead at once (a single instant retry can still lose
  // that race). Anything else is rethrown immediately.
  const MAX_ATTEMPTS = 3;
  return client.$extends({
    query: {
      async $allOperations({ query, args }) {
        for (let attempt = 1; ; attempt++) {
          try {
            return await query(args);
          } catch (error) {
            const isStaleConnection =
              error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P1017";
            if (!isStaleConnection || attempt >= MAX_ATTEMPTS) throw error;
            await sleep(attempt * 75);
          }
        }
      },
    },
  });
}

export const prisma = global.__prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}
