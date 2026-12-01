"use server";

import { revalidatePath } from "next/cache";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionStudentProfile, getActionCompanyStaff } from "@/lib/rbac";
import { applicationStatusSchema } from "@/lib/validation/application";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

export async function applyToPostingAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "You must be signed in as a student." };

  const postingId = formData.get("postingId");
  if (typeof postingId !== "string") return { error: "Missing posting." };

  const posting = await prisma.posting.findUnique({ where: { id: postingId } });
  if (!posting) return { error: "This posting no longer exists." };
  if (posting.status !== "OPEN") return { error: "This posting is closed." };
  if (posting.applicationDeadline < new Date()) return { error: "The application deadline has passed." };

  const existing = await prisma.application.findUnique({
    where: { studentId_postingId: { studentId: context.profile.id, postingId } },
  });
  if (existing) return { error: "You already applied to this posting." };

  await prisma.application.create({
    data: { studentId: context.profile.id, postingId, status: "APPLIED" },
  });

  revalidatePath("/student/applications");
  revalidatePath(`/student/postings/${postingId}`);
  return { success: "Application submitted." };
}

export async function withdrawApplicationAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "You must be signed in as a student." };

  const applicationId = formData.get("applicationId");
  if (typeof applicationId !== "string") return { error: "Missing application." };

  const result = await prisma.application.updateMany({
    where: {
      id: applicationId,
      studentId: context.profile.id,
      status: { in: ["APPLIED", "SHORTLISTED"] },
    },
    data: { status: "WITHDRAWN" },
  });
  if (result.count === 0) {
    return { error: "This application can no longer be withdrawn." };
  }

  revalidatePath("/student/applications");
  return { success: "Application withdrawn." };
}

export async function updateApplicationStatusAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "You must be signed in as company staff." };

  const applicationId = formData.get("applicationId");
  if (typeof applicationId !== "string") return { error: "Missing application." };

  const parsed = applicationStatusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const application = await prisma.application.findFirst({
    where: { id: applicationId, status: { not: "WITHDRAWN" }, posting: { companyId: context.companyId } },
  });
  if (!application) return { error: "Application not found." };

  const result = await prisma.application.updateMany({
    where: { id: application.id, status: { not: "WITHDRAWN" }, posting: { companyId: context.companyId } },
    data: { status: parsed.data.status },
  });
  if (!result.count) return { error: "This application has been withdrawn or is no longer available." };

  revalidatePath("/company/postings");
  return { success: "Application updated." };
}
