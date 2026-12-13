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

  const result = await prisma.$transaction(async (tx) => {
    const candidate = await tx.application.findUnique({
      where: { id: data.applicationId },
      select: { postingId: true },
    });
    if (!candidate) return { error: "Application not found." } satisfies ActionState;

    // Use the posting row as a shared lock for all placement confirmations
    // attached to it, making the duplicate check and insert one serialized unit.
    await tx.$queryRaw`SELECT "id" FROM "Posting" WHERE "id" = ${candidate.postingId} FOR UPDATE`;

    const application = await tx.application.findUnique({
      where: { id: data.applicationId },
      include: { student: true, posting: true },
    });
    if (!application) return { error: "Application not found." } satisfies ActionState;
    if (application.student.institutionId !== context.institutionId) {
      return { error: "This student is not at your institution." } satisfies ActionState;
    }
    if (application.status !== "ACCEPTED") {
      return { error: "Only accepted applications can be confirmed as placements." } satisfies ActionState;
    }

    const existingPlacement = await tx.placement.findFirst({
      where: { studentId: application.studentId, postingId: application.postingId },
    });
    if (existingPlacement) {
      return { error: "This placement has already been confirmed." } satisfies ActionState;
    }

    const academicSupervisorId = data.academicSupervisorId || null;
    if (academicSupervisorId) {
      const supervisor = await tx.user.findFirst({
        where: { id: academicSupervisorId, institutionId: context.institutionId, role: "INSTITUTION" },
      });
      if (!supervisor) {
        return { fieldErrors: { academicSupervisorId: ["Select a valid staff member"] } } satisfies ActionState;
      }
    }

    const industrySupervisorId = data.industrySupervisorId || null;
    if (industrySupervisorId) {
      const supervisor = await tx.user.findFirst({
        where: { id: industrySupervisorId, companyId: application.posting.companyId, role: "COMPANY" },
      });
      if (!supervisor) {
        return { fieldErrors: { industrySupervisorId: ["Select a valid company contact"] } } satisfies ActionState;
      }
    }

    await tx.placement.create({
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
    return { studentId: application.studentId };
  });
  if ("error" in result) return { error: result.error };
  if ("fieldErrors" in result) return { fieldErrors: result.fieldErrors };

  revalidatePath("/institution/students");
  revalidatePath(`/institution/students/${result.studentId}`);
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
