export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

type SessionIdentity = { id?: unknown; role?: unknown; sessionVersion?: unknown; signedInAt?: unknown };
type CurrentAccount = { id: string; role: string; sessionVersion: number };

export function isSessionIdentityValid(token: SessionIdentity, now = Date.now()): boolean {
  return typeof token.id === "string" && token.id.length > 0 &&
    (token.role === "STUDENT" || token.role === "INSTITUTION" || token.role === "COMPANY") &&
    typeof token.sessionVersion === "number" && Number.isInteger(token.sessionVersion) && token.sessionVersion >= 0 &&
    typeof token.signedInAt === "number" && Number.isFinite(token.signedInAt) &&
    token.signedInAt <= now && now - token.signedInAt < SESSION_MAX_AGE_SECONDS * 1000;
}

export function isSessionCurrent(token: SessionIdentity, account: CurrentAccount | null, now = Date.now()): boolean {
  return isSessionIdentityValid(token, now) && !!account && token.id === account.id &&
    token.role === account.role && token.sessionVersion === account.sessionVersion;
}

export function safeRedirectPath(raw: unknown): string | undefined {
  if (typeof raw !== "string" || raw.length > 2048 || !raw.startsWith("/") || raw.startsWith("//")) return undefined;
  if (/[\\\u0000-\u0020\u007f]/.test(raw) || /%(?:2f|5c|25|0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw)) return undefined;
  try {
    const parsed = new URL(raw, "https://attache.invalid");
    if (parsed.origin !== "https://attache.invalid") return undefined;
    return raw;
  } catch { return undefined; }
}
