import type { NextConfig } from "next";
import path from "node:path";

// Baseline security headers, applied to every route. RBAC and CSRF are
// enforced in proxy.ts and in each server action / route handler — these
// headers are a defense-in-depth layer, not the primary control.
//
// Content-Security-Policy is deliberately NOT set here: it needs a fresh
// per-request nonce to allow Next.js's own hydration scripts while still
// blocking arbitrary inline scripts, so it's generated in src/proxy.ts
// instead (see buildCspHeader there). A static nonce-less CSP would either
// have to allow 'unsafe-inline' script-src (defeating much of the point)
// or block Next's own scripts outright.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  // Only takes effect over HTTPS; harmless over local HTTP dev.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    root: path.join(__dirname),
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/:section(student|company|institution|settings|onboarding|api)/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
