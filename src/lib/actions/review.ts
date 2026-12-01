"use server";

import { revalidatePath } from "next/cache";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionStudentProfile } from "@/lib/rbac";
import { reviewSchema } from "@/lib/validation/review";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

export async function submitReviewAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "You must be signed in as a student." };

  const parsed = reviewSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const placement = await prisma.placement.findFirst({
    where: { studentId: context.profile.id, companyId: data.companyId },
  });
  if (!placement) {
    return { error: "You can only review a company you were placed at." };
  }

  const existing = await prisma.review.findUnique({
    where: { studentId_companyId: { studentId: context.profile.id, companyId: data.companyId } },
  });
  if (existing) {
    await prisma.review.update({
      where: { id: existing.id },
      data: { rating: data.rating, comment: data.comment || null },
    });
  } else {
    await prisma.review.create({
      data: {
        studentId: context.profile.id,
        companyId: data.companyId,
        rating: data.rating,
        comment: data.comment || null,
      },
    });
  }

  revalidatePath(`/companies/${data.companyId}`);
  return { success: "Review submitted." };
}
