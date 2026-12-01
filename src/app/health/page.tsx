import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/badge";

// Health checks must run live on every request, not be prerendered/cached.
export const dynamic = "force-dynamic";

async function checkDatabase() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export default async function HealthPage() {
  const db = await checkDatabase();

  return (
    <main className="mx-auto flex flex-1 max-w-md flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">System status</h1>

      <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-900 dark:text-gray-100">Database</span>
          <Badge color={db.ok ? "emerald" : "red"}>{db.ok ? "Connected" : "Unreachable"}</Badge>
        </div>
        {!db.ok && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {db.message}. Start Postgres with{" "}
            <code className="rounded bg-gray-100 px-1 py-0.5 dark:bg-gray-800">docker compose up -d</code> and
            run migrations.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-900 dark:text-gray-100">App server</span>
          <Badge color="emerald">Running</Badge>
        </div>
      </div>
    </main>
  );
}
