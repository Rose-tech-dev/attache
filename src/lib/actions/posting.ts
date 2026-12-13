"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionCompanyStaff } from "@/lib/rbac";
import { postingSchema } from "@/lib/validation/posting";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

function parseRelevantFields(formData: FormData): string[] {
  const raw = formData.get("relevantFields");
  if (typeof raw !== "string") return [];
  return Array.from(new Set(raw.split(",").map((s) => s.trim()).filter(Boolean)));
}

export async function createPostingAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "You must be signed in as company staff." };

  const parsed = postingSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    relevantFields: parseRelevantFields(formData),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const posting = await prisma.posting.create({
    data: {
      companyId: context.companyId,
      title: data.title,
      description: data.description,
      type: data.type,
      county: data.county,
      durationWeeks: data.durationWeeks,
      stipend: data.stipend ?? null,
      slots: data.slots,
      relevantFields: data.relevantFields,
      applicationDeadline: data.applicationDeadline,
    },
  });

  revalidatePath("/company/postings");
  redirect(`/company/postings/${posting.id}`);
}

export async function updatePostingAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "You must be signed in as company staff." };

  const postingId = formData.get("postingId");
  if (typeof postingId !== "string") return { error: "Missing posting." };

  const parsed = postingSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    relevantFields: parseRelevantFields(formData),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const lockedPosting = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Posting"
      WHERE "id" = ${postingId} AND "companyId" = ${context.companyId}
      FOR UPDATE
    `;
    if (lockedPosting.length === 0) return { kind: "missing" as const };

    const acceptedCount = await tx.application.count({
      where: { postingId, status: "ACCEPTED" },
    });
    if (data.slots < acceptedCount) return { kind: "capacity" as const };

    const updated = await tx.posting.updateMany({
      where: { id: postingId, companyId: context.companyId },
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        county: data.county,
        durationWeeks: data.durationWeeks,
        stipend: data.stipend ?? null,
        slots: data.slots,
        relevantFields: data.relevantFields,
        applicationDeadline: data.applicationDeadline,
      },
    });
    return updated.count ? { kind: "updated" as const } : { kind: "missing" as const };
  });
  if (result.kind === "missing") return { error: "Posting not found." };
  if (result.kind === "capacity") {
    return { error: "Slots cannot be fewer than the number of accepted applicants." };
  }

  revalidatePath("/company/postings");
  revalidatePath(`/company/postings/${postingId}`);
  redirect(`/company/postings/${postingId}`);
}

export async function setPostingStatusAction(postingId: string, status: "OPEN" | "CLOSED") {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "You must be signed in as company staff." };

  const result = await prisma.posting.updateMany({
    where: { id: postingId, companyId: context.companyId },
    data: { status },
  });
  if (result.count === 0) return { error: "Posting not found." };

  revalidatePath("/company/postings");
  revalidatePath(`/company/postings/${postingId}`);
  return { success: true };
}
