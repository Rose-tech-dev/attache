"use server";

import { revalidatePath } from "next/cache";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import { getActionStudentProfile, getActionInstitutionStaff, getActionCompanyStaff } from "@/lib/rbac";
import {
  studentProfileUpdateSchema,
  institutionProfileUpdateSchema,
  companyProfileUpdateSchema,
} from "@/lib/validation/profile";
import { saveUpload, deleteUpload, UploadError } from "@/lib/storage";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/constants";
import { checkRateLimit } from "@/lib/rate-limit";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
} | undefined;

function parseSkills(formData: FormData): string[] {
  const raw = formData.get("skills");
  if (typeof raw !== "string" || !raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 30);
}

export async function updateStudentProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "You must be signed in as a student." };

  const parsed = studentProfileUpdateSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    skills: parseSkills(formData),
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  const course = await prisma.course.findUnique({ where: { id: data.courseId } });
  if (!course || (course.institutionId && course.institutionId !== context.profile.institutionId)) return { fieldErrors: { courseId: ["Select a valid course for your institution"] } };

  await prisma.studentProfile.update({
    where: { id: context.profile.id },
    data: {
      fullName: data.fullName,
      courseId: data.courseId,
      yearOfStudy: data.yearOfStudy,
      county: data.county,
      skills: data.skills,
      bio: data.bio || null,
      phone: data.phone || null,
    },
  });

  revalidatePath("/student/profile");
  return { success: "Profile updated." };
}

export async function uploadCvAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "You must be signed in as a student." };

  const file = formData.get("cv");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file to upload." };
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) return { error: `This file is too large. Upload a file of ${Math.round(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024))} MB or less.` };
  if (!(await checkRateLimit("cv-upload:" + context.session.user.id, { limit: 10, windowSeconds: 300 })).allowed) return { error: "Too many uploads. Please try again in a few minutes." };

  let savedKey: string | undefined;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { key } = await saveUpload({ buffer, folder: "cv" });
    savedKey = key;

    const previousKey = context.profile.cvFileUrl;
    const updated = await prisma.studentProfile.updateMany({
      where: { id: context.profile.id, userId: context.session.user.id, cvFileUrl: previousKey },
      data: { cvFileUrl: key },
    });
    if (updated.count !== 1) {
      await deleteUpload(key);
      return { error: "Your CV changed during this upload. Please refresh and try again." };
    }
    savedKey = undefined;
    if (previousKey) {
      await deleteUpload(previousKey);
    }
  } catch (error) {
    if (savedKey) await deleteUpload(savedKey);
    if (error instanceof UploadError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/student/profile");
  return { success: "CV uploaded." };
}

export async function updateInstitutionProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "You must be signed in as institution staff." };

  const parsed = institutionProfileUpdateSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;
  const emailDomains = Array.from(
    new Set(
      (data.emailDomainsRaw ?? "")
        .split(",")
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  await prisma.institution.update({
    where: { id: context.institutionId },
    data: {
      name: data.name,
      type: data.type,
      county: data.county,
      contactPersonName: data.contactPersonName,
      contactEmail: data.contactEmail,
      emailDomains,
    },
  });

  revalidatePath("/institution/profile");
  return { success: "Profile updated." };
}

export async function updateCompanyProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "You must be signed in as company staff." };

  const parsed = companyProfileUpdateSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const data = parsed.data;

  await prisma.company.update({
    where: { id: context.companyId },
    data: {
      name: data.name,
      industry: data.industry,
      description: data.description,
      county: data.county,
      contactPersonName: data.contactPersonName,
      contactEmail: data.contactEmail,
    },
  });

  revalidatePath("/company/profile");
  return { success: "Profile updated." };
}
