import { NextResponse, type NextRequest } from "next/server";
import * as z from "zod";
import { findInstitutionByEmailDomain, findCompanyByEmailDomain, isFreeWebmailDomain, extractDomain } from "@/lib/domain-match";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const querySchema = z.object({
  email: z.email(),
  kind: z.enum(["institution", "company"]),
});

// Public, read-only, and only ever used to speed up onboarding forms — it
// never returns anything sensitive (no PII beyond an org name/id).
export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rateLimit = await checkRateLimit(`domain-lookup:${ip}`, { limit: 30, windowSeconds: 60 });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } });
  }

  const parsed = querySchema.safeParse({
    email: request.nextUrl.searchParams.get("email"),
    kind: request.nextUrl.searchParams.get("kind"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  }

  const { email, kind } = parsed.data;
  const domain = extractDomain(email);
  const freeWebmail = isFreeWebmailDomain(domain);

  if (kind === "institution") {
    const institution = await findInstitutionByEmailDomain(email);
    return NextResponse.json({
      matched: !!institution,
      freeWebmail,
      institution: institution
        ? { id: institution.id, name: institution.name, type: institution.type, verified: institution.verified }
        : null,
    });
  }

  const company = await findCompanyByEmailDomain(email);
  return NextResponse.json({
    matched: !!company,
    freeWebmail,
    company: company
      ? { id: company.id, name: company.name, verified: company.verified }
      : null,
  });
}
