"use server";

import { revalidatePath } from "next/cache";
import { getActionCompanyStaff, getActionInstitutionStaff } from "@/lib/rbac";
import { checkRateLimit } from "@/lib/rate-limit";
import { evaluationCriteria, type EvaluationType } from "@/lib/attachment-rubric";
import { submitAttachmentEvaluation, type EvaluationActor, type EvaluationResult } from "@/lib/attachment-evaluation";
import { createEvaluationStore } from "@/lib/attachment-evaluation-store";

async function submit(type: EvaluationType, actor: EvaluationActor, form: FormData): Promise<EvaluationResult> {
  if (!(await checkRateLimit("attachment-assessment:" + actor.id, { limit: 20, windowSeconds: 300 })).allowed) return { error: "Please wait a moment before submitting another assessment." };
  const scores: Record<string, number> = {};
  for (const criterion of evaluationCriteria(type)) {
    const value = form.get(criterion.key);
    if (typeof value === "string" && value.trim() !== "") scores[criterion.key] = Number(value);
  }
  try {
    const result = await submitAttachmentEvaluation(actor, type, { placementId: form.get("placementId"), revision: Number(form.get("revision")), assessorName: form.get("assessorName"), rubricScores: scores, comments: form.get("comments"), ...(type === "ACADEMIC" ? { observations: form.get("observations"), assessedOn: form.get("assessedOn") } : {}) }, createEvaluationStore());
    if (result.success) for (const path of ["/student/logbook", "/student/placement", "/company/interns/" + result.placementId, "/institution/placements/" + result.placementId + "/logbook", "/institution/placements/" + result.placementId + "/assessment"]) revalidatePath(path);
    return result;
  } catch { return { error: "The assessment could not be saved. Please try again; your entered text is still here." }; }
}
export async function submitWorkEvaluationAction(_previous: EvaluationResult, form: FormData): Promise<EvaluationResult> {
  const context = await getActionCompanyStaff();
  if (!context) return { error: "Sign in as the assigned work supervisor." };
  return submit("INDUSTRY", { id: context.session.user.id, email: context.session.user.email ?? "", role: "COMPANY", companyId: context.companyId }, form);
}
export async function submitSchoolSupervisionAction(_previous: EvaluationResult, form: FormData): Promise<EvaluationResult> {
  const context = await getActionInstitutionStaff();
  if (!context) return { error: "Sign in as the assigned school assessor." };
  return submit("ACADEMIC", { id: context.session.user.id, email: context.session.user.email ?? "", role: "INSTITUTION", institutionId: context.institutionId }, form);
}
