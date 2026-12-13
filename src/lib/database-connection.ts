export function resolveDatabaseConnection(
  environment: Record<string, string | undefined>,
  optional = false,
): string | undefined {
  if (environment.DATABASE_URL) return environment.DATABASE_URL;
  if (optional) return undefined;
  throw new Error("The database is not configured.");
}

export function getDatabaseConnectionString(optional = false) {
  return resolveDatabaseConnection(process.env, optional);
}
