"use server";

import { headers } from "next/headers";
import * as z from "zod";
import { AuthError } from "next-auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signIn } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { safeRedirectPath } from "@/lib/session-security";
import { extractDomain, findInstitutionByEmailDomain, isFreeWebmailDomain } from "@/lib/domain-match";
import {
  registerStudentSchema,
  registerInstitutionSchema,
  registerCompanySchema,
  loginSchema,
} from "@/lib/validation/auth";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

async function isRegisterRateLimited() {
  const ip = getClientIp(await headers());
  const result = await checkRateLimit(`register:${ip}`, { limit: 8, windowSeconds: 600 });
  return !result.allowed;
}

function parseDomainsList(raw: string | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)
    )
  );
}

async function signInAfterRegister(email: string, password: string, redirectTo: string) {
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "Account created. Please sign in.",
      } satisfies ActionState;
    }
    throw error;
  }
}

export async function registerStudentAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (await isRegisterRateLimited()) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = registerStudentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    return { error: "An account with this email already exists." };
  }

  const institution = await prisma.institution.findUnique({ where: { id: data.institutionId } });
  if (!institution) {
    return { fieldErrors: { institutionId: ["Select a valid institution"] } };
  }
  const course = await prisma.course.findUnique({ where: { id: data.courseId } });
  if (!course || (course.institutionId && course.institutionId !== institution.id)) {
    return { fieldErrors: { courseId: ["Select a valid course for this institution"] } };
  }

  const domainMatch = await findInstitutionByEmailDomain(data.email);
  const domainVerified = domainMatch?.id === institution.id;

  const passwordHash = await hashPassword(data.password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email: data.email, passwordHash, role: "STUDENT", domainVerified },
    });
    await tx.studentProfile.create({
      data: {
        userId: user.id,
        fullName: data.fullName,
        institutionId: institution.id,
        courseId: course.id,
        yearOfStudy: data.yearOfStudy,
        county: data.county,
        skills: [],
        phone: data.phone || null,
      },
    });
  });

  return signInAfterRegister(data.email, data.password, "/student/dashboard");
}

export async function registerInstitutionAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (await isRegisterRateLimited()) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = registerInstitutionSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    return { error: "An account with this email already exists." };
  }

  const registrationDomain = extractDomain(data.email);
  const declaredDomains = parseDomainsList(data.emailDomainsRaw);
  // The registering staff member's own domain is always trusted as one of
  // the institution's domains, even if they didn't list it explicitly.
  const emailDomains = Array.from(new Set([registrationDomain, ...declaredDomains])).filter(Boolean);
  const domainVerified = !isFreeWebmailDomain(registrationDomain);

  const passwordHash = await hashPassword(data.password);

  await prisma.$transaction(async (tx) => {
    const institution = await tx.institution.create({
      data: {
        name: data.name,
        type: data.type,
        verified: false,
        county: data.county,
        contactPersonName: data.contactPersonName,
        contactEmail: data.email,
        emailDomains,
      },
    });
    await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: "INSTITUTION",
        domainVerified,
        institutionId: institution.id,
      },
    });
  });

  return signInAfterRegister(data.email, data.password, "/institution/dashboard");
}

export async function registerCompanyAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (await isRegisterRateLimited()) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = registerCompanySchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    return { error: "An account with this email already exists." };
  }

  const domain = extractDomain(data.email);
  const freeWebmail = isFreeWebmailDomain(domain);

  const existingCompanyWithDomain = !freeWebmail
    ? await prisma.company.findFirst({ where: { emailDomain: { equals: domain, mode: "insensitive" } } })
    : null;
  if (existingCompanyWithDomain) {
    return {
      error:
        `${existingCompanyWithDomain.name} is already registered with this domain. ` +
        "Contact them to be added as staff, or use a different corporate email.",
    };
  }

  const passwordHash = await hashPassword(data.password);

  await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: data.name,
        industry: data.industry,
        description: data.description,
        verified: false,
        county: data.county,
        contactPersonName: data.contactPersonName,
        contactEmail: data.email,
        // Free-webmail employers can still register (flagged, not blocked)
        // but don't get a recognized corporate domain on file.
        emailDomain: freeWebmail ? null : domain,
      },
    });
    await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: "COMPANY",
        domainVerified: !freeWebmail,
        companyId: company.id,
      },
    });
  });

  return signInAfterRegister(data.email, data.password, "/company/dashboard");
}

export async function loginAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const ip = getClientIp(await headers());
  const rateLimit = await checkRateLimit(`login-action:${ip}`, { limit: ip === "unattributed" ? 100 : 30, windowSeconds: 300 });
  if (!rateLimit.allowed) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = loginSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const callbackUrl = safeRedirectPath(formData.get("callbackUrl"));

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: callbackUrl ?? "/",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        const code = (error as { code?: string }).code;
        if (code === "too_many_attempts") {
          return { error: "Too many attempts. Please try again in a few minutes." };
        }
        return { error: "Incorrect email or password." };
      }
      return { error: "Something went wrong signing you in. Please try again." };
    }
    throw error;
  }
}
