import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { sessionAuthConfig } from "@/lib/auth-session";

const { auth } = NextAuth(sessionAuthConfig);

const ROLE_PREFIXES = {
  STUDENT: "/student",
  INSTITUTION: "/institution",
  COMPANY: "/company",
} as const;

const ROLE_HOME = {
  STUDENT: "/student/dashboard",
  INSTITUTION: "/institution/dashboard",
  COMPANY: "/company/dashboard",
} as const;

const PUBLIC_PATHS = ["/", "/health", "/login", "/register", "/companies"];

function buildCspHeader(nonce: string) {
  const isDev = process.env.NODE_ENV === "development";
  return `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' data: blob:;
    font-src 'self' data:;
    connect-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
  `
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Every response must carry the same nonce-bound CSP header, whether it's a
// pass-through, a redirect, or the eventual page render — Next.js reads the
// nonce back out of this header (via the x-nonce request header below) to
// stamp its own framework scripts, so a response missing it breaks hydration.
function withSecurityHeaders(response: NextResponse, cspHeader: string) {
  response.headers.set("Content-Security-Policy", cspHeader);
  return response;
}

// This is defense-in-depth for navigation UX (redirecting to the right
// dashboard, keeping people out of the wrong role's URL space). It is NOT
// the source of truth for authorization — every Server Action and route
// handler re-checks ownership/role itself, since proxy coverage can be
// silently bypassed by routing changes (see Next.js proxy docs).
export default auth((req) => {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const cspHeader = buildCspHeader(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const { pathname } = req.nextUrl;
  const session = req.auth;

  const next = () =>
    withSecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }), cspHeader);
  const redirect = (url: URL) => withSecurityHeaders(NextResponse.redirect(url), cspHeader);

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isPublic) return next();

  if (!session?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return redirect(loginUrl);
  }

  const ownPrefix = ROLE_PREFIXES[session.user.role];
  const isOwnArea = pathname === ownPrefix || pathname.startsWith(`${ownPrefix}/`);
  const isAnotherRoleArea = Object.values(ROLE_PREFIXES).some(
    (prefix) => prefix !== ownPrefix && (pathname === prefix || pathname.startsWith(`${prefix}/`))
  );

  if (isAnotherRoleArea && !isOwnArea) {
    return redirect(new URL(ROLE_HOME[session.user.role], req.url));
  }

  if (pathname === ownPrefix) {
    return redirect(new URL(ROLE_HOME[session.user.role], req.url));
  }

  return next();
});

// API routes are excluded here and enforce their own auth/ownership checks
// individually (see each route handler) — some, like domain-lookup, are
// intentionally public and must work before a user is signed in. Static
// files (anything under /public — logo.png, the app icon, etc.) are also
// excluded: gating them behind auth broke Next's own image optimizer, which
// fetches them server-side and got a login redirect instead of image bytes.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\\..*).*)"],
};
