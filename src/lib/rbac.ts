import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/client";

/**
 * Page/Server-Component helpers — redirect on failure rather than throwing,
 * since there's no error boundary to catch a thrown error mid-render here.
 */

export async function requirePageSession() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session;
}

export async function requirePageRole(role: UserRole | UserRole[]) {
  const session = await requirePageSession();
  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(session.user.role)) redirect("/");
  return session;
}

export async function requirePageStudentProfile() {
  const session = await requirePageRole("STUDENT");
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) redirect("/onboarding");
  return { session, profile };
}

export async function requirePageInstitutionStaff() {
  const session = await requirePageRole("INSTITUTION");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.institutionId) redirect("/onboarding");
  return { session, institutionId: user.institutionId };
}

export async function requirePageCompanyStaff() {
  const session = await requirePageRole("COMPANY");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.companyId) redirect("/onboarding");
  return { session, companyId: user.companyId };
}

/**
 * Server Action / mutation helpers — never redirect (actions can be called
 * from anywhere in the tree); callers turn a null/false result into a typed
 * `{ error }` response instead. Ownership itself is enforced by folding the
 * owning FK into each mutation's `where` clause (see individual actions),
 * not by these helpers alone.
 */

export async function getActionSession() {
  return auth();
}

export async function getActionStudentProfile() {
  const session = await auth();
  if (!session?.user || session.user.role !== "STUDENT") return null;
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) return null;
  return { session, profile };
}

export async function getActionInstitutionStaff() {
  const session = await auth();
  if (!session?.user || session.user.role !== "INSTITUTION") return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.institutionId) return null;
  return { session, institutionId: user.institutionId };
}

export async function getActionCompanyStaff() {
  const session = await auth();
  if (!session?.user || session.user.role !== "COMPANY") return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.companyId) return null;
  return { session, companyId: user.companyId };
}
