import { prisma } from "@/lib/prisma";
import { FREE_EMAIL_DOMAINS } from "@/lib/constants";

export function extractDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

export function isFreeWebmailDomain(domain: string): boolean {
  return (FREE_EMAIL_DOMAINS as readonly string[]).includes(domain.toLowerCase());
}

/**
 * Matches an email domain against a known institution's emailDomains list.
 * Matching is exact and case-insensitive, and is only ever used to speed up
 * onboarding / raise trust — never for authorization.
 */
export async function findInstitutionByEmailDomain(email: string) {
  const domain = extractDomain(email);
  if (!domain) return null;

  const institutions = await prisma.institution.findMany({
    select: { id: true, name: true, type: true, verified: true, emailDomains: true },
  });

  return (
    institutions.find((institution) =>
      institution.emailDomains.some((d) => d.toLowerCase() === domain)
    ) ?? null
  );
}

/** Matches an email domain against a known company's emailDomain. */
export async function findCompanyByEmailDomain(email: string) {
  const domain = extractDomain(email);
  if (!domain) return null;

  return prisma.company.findFirst({
    where: { emailDomain: { equals: domain, mode: "insensitive" } },
    select: { id: true, name: true, verified: true, emailDomain: true },
  });
}
