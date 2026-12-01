import { z } from "zod";
import { LOGBOOK_WEEKS } from "./weekly-logbook";
import { evaluationCriteria, type EvaluationType } from "./attachment-rubric";

export type EvaluationActor = { id: string; role: string; email: string; companyId?: string; institutionId?: string };
export type EvaluationPlacement = {
  id: string; studentId: string; companyId: string; institutionId: string;
  industrySupervisorId: string | null; academicSupervisorId: string | null;
  status: string; startDate: Date; posting: { type: string };
  logbookEntries: { weekNumber: number; signedAt: Date | null }[];
};
export type EvaluationWrite = {
  assessorType: EvaluationType; rubricScores: Record<string, number>; totalScore: number;
  observations: string | null; comments: string; assessedOn: Date | null;
  assessorName: string; assessorEmail: string; submittedById: string; submittedAt: Date;
};
export type EvaluationRecord = EvaluationWrite & { id: string; placementId: string; revision: number };
export interface EvaluationStore {
  getPlacement: (id: string) => Promise<EvaluationPlacement | null>;
  getEvaluation: (placementId: string, type: EvaluationType) => Promise<EvaluationRecord | null>;
  writeEvaluation: (placementId: string, type: EvaluationType, expectedRevision: number | null, data: EvaluationWrite, actor: EvaluationActor) => Promise<boolean>;
}
export type EvaluationResult = { error?: string; success?: string; fieldErrors?: Record<string, string[]>; placementId?: string; studentId?: string };
export function canAssessAttachment(actor: EvaluationActor, type: EvaluationType, placement: EvaluationPlacement) {
  if (placement.posting.type !== "ATTACHMENT") return false;
  return type === "INDUSTRY"
    ? actor.role === "COMPANY" && actor.companyId === placement.companyId && actor.id === placement.industrySupervisorId
    : actor.role === "INSTITUTION" && actor.institutionId === placement.institutionId && actor.id === placement.academicSupervisorId;
}
export function workEvaluationReady(placement: Pick<EvaluationPlacement, "status" | "logbookEntries">) {
  if (placement.status === "COMPLETED") return true;
  const signed = new Set(placement.logbookEntries.filter((week) => week.signedAt).map((week) => week.weekNumber));
  return Array.from({ length: LOGBOOK_WEEKS }, (_, index) => index + 1).every((week) => signed.has(week));
}
function localDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Africa/Nairobi" }).formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)!.value).join("-");
}
function realDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export async function submitAttachmentEvaluation(actor: EvaluationActor, type: EvaluationType, input: unknown, store: EvaluationStore, now = new Date()): Promise<EvaluationResult> {
  const max = type === "INDUSTRY" ? 5 : 10;
  const min = type === "INDUSTRY" ? 1 : 0;
  const shape = Object.fromEntries(evaluationCriteria(type).map((criterion) => [criterion.key, z.number().int().min(min).max(max)]));
  const schema = z.object({
    placementId: z.string().min(1), revision: z.number().int().min(0),
    assessorName: z.string().trim().min(3, "Enter your full name.").max(120),
    rubricScores: z.object(shape).strict(),
    comments: z.string().trim().min(10, "Add a supervisor comment (at least 10 characters).").max(2000),
    observations: type === "ACADEMIC" ? z.string().trim().min(20, "Describe what you observed (at least 20 characters).").max(4000) : z.string().max(4000).optional(),
    assessedOn: type === "ACADEMIC" ? z.string().refine(realDate, "Enter a valid supervision date.") : z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] === "rubricScores" && issue.path[1] ? issue.path[1] : issue.path[0] ?? "form");
      (fieldErrors[key] ??= []).push(issue.message);
    }
    return { error: "Check the highlighted assessment fields.", fieldErrors };
  }
  const data = parsed.data;
  const placement = await store.getPlacement(data.placementId);
  if (!placement || !canAssessAttachment(actor, type, placement)) return { error: "Only the assigned assessor for this attachment can submit this form." };
  if (!["ACTIVE", "COMPLETED"].includes(placement.status)) return { error: "This attachment is not available for assessment." };
  if (type === "INDUSTRY" && !workEvaluationReady(placement)) return { error: "Complete the eight weekly signatures or have the school mark the attachment complete before submitting the final evaluation." };
  if (type === "ACADEMIC" && data.assessedOn && (data.assessedOn > localDate(now) || data.assessedOn < localDate(placement.startDate))) return { error: "The supervision date must be between the attachment start and today.", fieldErrors: { assessedOn: ["Choose the date the supervision took place."] } };
  const existing = await store.getEvaluation(placement.id, type);
  if (existing && existing.revision !== data.revision) return { error: "This assessment changed in another tab. Reload before saving." };
  const rubricScores = data.rubricScores as Record<string, number>;
  const saved = await store.writeEvaluation(placement.id, type, existing?.revision ?? null, {
    assessorType: type, rubricScores, totalScore: Object.values(rubricScores).reduce((sum, score) => sum + score, 0),
    observations: type === "ACADEMIC" ? data.observations! : null, comments: data.comments,
    assessedOn: type === "ACADEMIC" ? new Date(data.assessedOn! + "T00:00:00Z") : null,
    assessorName: data.assessorName, assessorEmail: actor.email, submittedById: actor.id, submittedAt: now,
  }, actor);
  return saved ? { success: type === "ACADEMIC" ? "School supervision observations and grades saved." : "Final work-supervisor evaluation saved.", placementId: placement.id, studentId: placement.studentId } : { error: "The assessment or assigned assessor changed. Reload before trying again." };
}
