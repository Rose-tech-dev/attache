"use server";
import { submitSchoolSupervisionAction, submitWorkEvaluationAction } from "@/lib/actions/attachment-evaluation";
import type { EvaluationResult } from "@/lib/attachment-evaluation";
export type ActionState = EvaluationResult | undefined;
export async function submitAcademicAssessmentAction(previous: ActionState, form: FormData): Promise<ActionState> {
  return submitSchoolSupervisionAction(previous ?? {}, form);
}
export async function submitIndustryAssessmentAction(previous: ActionState, form: FormData): Promise<ActionState> {
  return submitWorkEvaluationAction(previous ?? {}, form);
}
