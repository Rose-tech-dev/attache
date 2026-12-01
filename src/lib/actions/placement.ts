"use server";

import { revalidatePath } from "next/cache";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionInstitutionStaff } from "@/lib/rbac";
import {
  placementConfirmSchema,
  placementSupervisorSchema,
  placementStatusSchema,
} from "@/lib/validation/placement";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

export async function confirmPlacementAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "You must be signed in as institution staff." };

  const parsed = placementConfirmSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const application = await prisma.application.findUnique({
    where: { id: data.applicationId },
    include: { student: true, posting: true },
  });
  if (!application) return { error: "Application not found." };
  if (application.student.institutionId !== context.institutionId) {
    return { error: "This student is not at your institution." };
  }
  if (application.status !== "ACCEPTED") {
    return { error: "Only accepted applications can be confirmed as placements." };
  }

  const existingPlacement = await prisma.placement.findFirst({
    where: { studentId: application.studentId, postingId: application.postingId },
  });
  if (existingPlacement) return { error: "This placement has already been confirmed." };

  const academicSupervisorId = data.academicSupervisorId || null;
  if (academicSupervisorId) {
    const supervisor = await prisma.user.findFirst({
      where: { id: academicSupervisorId, institutionId: context.institutionId, role: "INSTITUTION" },
    });
    if (!supervisor) return { fieldErrors: { academicSupervisorId: ["Select a valid staff member"] } };
  }

  const industrySupervisorId = data.industrySupervisorId || null;
  if (industrySupervisorId) {
    const supervisor = await prisma.user.findFirst({
      where: { id: industrySupervisorId, companyId: application.posting.companyId, role: "COMPANY" },
    });
    if (!supervisor) return { fieldErrors: { industrySupervisorId: ["Select a valid company contact"] } };
  }

  await prisma.placement.create({
    data: {
      studentId: application.studentId,
      companyId: application.posting.companyId,
      postingId: application.postingId,
      institutionId: context.institutionId,
      startDate: data.startDate,
      status: "ACTIVE",
      academicSupervisorId,
      industrySupervisorId,
    },
  });

  revalidatePath("/institution/students");
  revalidatePath(`/institution/students/${application.studentId}`);
  return { success: "Placement confirmed." };
}

export async function updatePlacementSupervisorsAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "You must be signed in as institution staff." };

  const placementId = formData.get("placementId");
  if (typeof placementId !== "string") return { error: "Missing placement." };

  const parsed = placementSupervisorSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const placement = await prisma.placement.findFirst({
    where: { id: placementId, institutionId: context.institutionId },
  });
  if (!placement) return { error: "Placement not found." };

  const academicSupervisorId = data.academicSupervisorId || null;
  if (academicSupervisorId) {
    const supervisor = await prisma.user.findFirst({
      where: { id: academicSupervisorId, institutionId: context.institutionId, role: "INSTITUTION" },
    });
    if (!supervisor) return { fieldErrors: { academicSupervisorId: ["Select a valid staff member"] } };
  }

  const industrySupervisorId = data.industrySupervisorId || null;
  if (industrySupervisorId) {
    const supervisor = await prisma.user.findFirst({
      where: { id: industrySupervisorId, companyId: placement.companyId, role: "COMPANY" },
    });
    if (!supervisor) return { fieldErrors: { industrySupervisorId: ["Select a valid company contact"] } };
  }

  await prisma.placement.update({
    where: { id: placement.id },
    data: { academicSupervisorId, industrySupervisorId },
  });

  revalidatePath(`/institution/students/${placement.studentId}`);
  return { success: "Supervisors updated." };
}

export async function updatePlacementStatusAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "You must be signed in as institution staff." };

  const placementId = formData.get("placementId");
  if (typeof placementId !== "string") return { error: "Missing placement." };

  const parsed = placementStatusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await prisma.placement.updateMany({
    where: { id: placementId, institutionId: context.institutionId },
    data: {
      status: parsed.data.status,
      endDate: parsed.data.endDate ?? (parsed.data.status !== "ACTIVE" ? new Date() : undefined),
    },
  });
  if (result.count === 0) return { error: "Placement not found." };

  revalidatePath("/institution/students");
  return { success: "Placement updated." };
}
