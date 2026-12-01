"use server";

import { revalidatePath } from "next/cache";
import { getActionStudentProfile, getActionCompanyStaff } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { createLogbookStore } from "@/lib/logbook-store";
import { WEEKDAYS, saveDailyRecord, signWeeklyRecord, type LogbookResult } from "@/lib/weekly-logbook";

function refreshLogbook(result: LogbookResult) {
  if (!result.success || !result.placementId) return;
  for (const path of ["/student/logbook", "/student/dashboard", "/company/dashboard", "/company/interns", "/company/interns/" + result.placementId, "/institution/placements/" + result.placementId + "/logbook", "/institution/students/" + result.studentId]) revalidatePath(path);
}
export async function saveDailyLogbookAction(_previous: LogbookResult, form: FormData): Promise<LogbookResult> {
  const context = await getActionStudentProfile();
  if (!context) return { error: "Sign in as the student to fill this logbook." };
  if (!(await checkRateLimit("daily-logbook:" + context.session.user.id, { limit: 60, windowSeconds: 300 })).allowed) return { error: "Please wait a moment before saving again." };
  try {
    const result = await saveDailyRecord({ id: context.session.user.id, role: "STUDENT", email: context.session.user.email ?? "", studentId: context.profile.id }, {
      placementId: form.get("placementId"), weekNumber: form.get("weekNumber"), revision: form.get("revision"), mode: form.get("mode"),
      days: WEEKDAYS.map((day) => ({ day, activities: form.get(day + ".activities"), learning: form.get(day + ".learning") ?? "", hours: form.get(day + ".hours") })),
    }, createLogbookStore());
    refreshLogbook(result);
    return result;
  } catch { return { error: "Your logbook could not be saved. Your entered text is still here; please try again." }; }
}
export async function reviewWeeklyLogbookAction(_previous: LogbookResult, form: FormData): Promise<LogbookResult> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "Sign in as the assigned work supervisor to review this week." };
  if (!(await checkRateLimit("sign-logbook:" + context.session.user.id, { limit: 30, windowSeconds: 300 })).allowed) return { error: "Please wait a moment before reviewing again." };
  try {
    const result = await signWeeklyRecord({ id: context.session.user.id, role: "COMPANY", email: context.session.user.email ?? "", companyId: context.companyId }, {
      entryId: form.get("entryId"), revision: form.get("revision"), decision: form.get("decision"),
      signatureName: form.get("signatureName") ?? "", signatureImage: form.get("signatureImage") ?? "", consent: form.get("consent") === "on",
      behaviourRating: form.get("behaviourRating"), behaviourComment: form.get("behaviourComment") ?? "", supervisorComment: form.get("supervisorComment") ?? "",
    }, createLogbookStore());
    refreshLogbook(result);
    return result;
  } catch { return { error: "This review could not be saved. Please try again." }; }
}
