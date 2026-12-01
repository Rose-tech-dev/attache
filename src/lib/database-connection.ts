import { getConnectionString } from "@netlify/database";

export function resolveDatabaseConnection(
  environment: Record<string, string | undefined>,
  hostedConnection: () => string,
  optional = false,
): string | undefined {
  if (environment.NETLIFY === "true") {
    try { return hostedConnection(); }
    catch { if (optional) return undefined; throw new Error("The hosted database is not configured."); }
  }
  if (environment.DATABASE_URL) return environment.DATABASE_URL;
  if (optional) return undefined;
  throw new Error("The database is not configured.");
}

export function getDatabaseConnectionString(optional = false) {
  return resolveDatabaseConnection(process.env, getConnectionString, optional);
}
