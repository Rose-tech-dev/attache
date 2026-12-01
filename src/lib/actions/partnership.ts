"use server";

import { revalidatePath } from "next/cache";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionInstitutionStaff, getActionCompanyStaff } from "@/lib/rbac";
import { partnershipSchema, partnershipStatusSchema } from "@/lib/validation/partnership";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

export async function proposePartnershipAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "You must be signed in as institution staff." };

  const parsed = partnershipSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const company = await prisma.company.findUnique({ where: { id: data.companyId } });
  if (!company) return { fieldErrors: { companyId: ["Select a valid company"] } };

  const existing = await prisma.partnership.findFirst({
    where: { institutionId: context.institutionId, companyId: data.companyId, status: { in: ["PROPOSED", "ACTIVE"] } },
  });
  if (existing) return { error: "You already have an active or pending partnership with this company." };

  await prisma.partnership.create({
    data: {
      institutionId: context.institutionId,
      companyId: data.companyId,
      status: "PROPOSED",
      startDate: data.startDate,
      endDate: data.endDate ?? null,
      slotsOffered: data.slotsOffered,
      contactPerson: data.contactPerson,
    },
  });

  revalidatePath("/institution/partnerships");
  revalidatePath("/company/partnerships");
  return { success: "Partnership proposed." };
}

export async function updatePartnershipStatusAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const institutionContext = await getActionInstitutionStaff();
  const companyContext = institutionContext ? null : await getActionCompanyStaff();
  if (!institutionContext && !companyContext) {
    return { error: "You must be signed in as institution or company staff." };
  }

  const partnershipId = formData.get("partnershipId");
  if (typeof partnershipId !== "string") return { error: "Missing partnership." };

  const parsed = partnershipStatusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const where = institutionContext
    ? { id: partnershipId, institutionId: institutionContext.institutionId }
    : { id: partnershipId, companyId: companyContext!.companyId };

  const result = await prisma.partnership.updateMany({ where, data: { status: parsed.data.status } });
  if (result.count === 0) return { error: "Partnership not found." };

  revalidatePath("/institution/partnerships");
  revalidatePath("/company/partnerships");
  return { success: "Partnership updated." };
}
