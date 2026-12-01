import { ASSESSMENT_CRITERIA } from "./constants";
import { evaluationCriteria, type EvaluationType } from "./attachment-rubric";
type ReportRecord = { assessorType: string; rubricScores: unknown; totalScore: number; comments?: string | null; observations?: string | null; assessedOn?: Date | null; assessorName?: string; assessorEmail?: string; submittedAt?: Date };
type Context = { student: string; institution: string; company: string; posting: string; duration: string; type: string };
export function formatCombinedAssessment(context: Context, current: ReportRecord[], earlier: ReportRecord[] = []) {
  const lines = ["ATTACHÉ — " + (context.type === "ATTACHMENT" ? "ATTACHMENT ASSESSMENT" : "PLACEMENT ASSESSMENT"), "================================", "Student: " + context.student, "Institution: " + context.institution, "Company: " + context.company, "Posting: " + context.posting, "Duration: " + context.duration, ""];
  const totals: (number | null)[] = [];
  for (const type of ["ACADEMIC", "INDUSTRY"] as EvaluationType[]) {
    const detailed = current.find((record) => record.assessorType === type);
    const record = detailed ?? earlier.find((record) => record.assessorType === type);
    lines.push(type === "ACADEMIC" ? "SCHOOL SUPERVISION & GRADING" : "FINAL WORK-SUPERVISOR CONDUCT EVALUATION", "--------------------------------");
    if (!record) { lines.push("Not submitted.", ""); totals.push(null); continue; }
    if (!detailed) lines.push("Earlier general assessment");
    const criteria = detailed ? evaluationCriteria(type) : ASSESSMENT_CRITERIA;
    const max = detailed && type === "INDUSTRY" ? 5 : 10;
    const scores = record.rubricScores as Record<string, number>;
    for (const criterion of criteria) lines.push(criterion.label + ": " + (scores[criterion.key] ?? "—") + " / " + max);
    lines.push("Total: " + record.totalScore + " / 50");
    if (record.assessedOn) lines.push("Supervision date: " + record.assessedOn.toISOString().slice(0, 10));
    if (record.observations) lines.push("Assessor observations: " + record.observations);
    if (record.comments) lines.push("Comments: " + record.comments);
    if (record.assessorName) lines.push("Assessor: " + record.assessorName + (record.assessorEmail ? " (" + record.assessorEmail + ")" : ""));
    if (record.submittedAt) lines.push("Submitted: " + record.submittedAt.toISOString());
    lines.push(""); totals.push(record.totalScore);
  }
  lines.push(totals.every((score) => score !== null) ? "COMBINED TOTAL: " + totals.reduce<number>((sum, score) => sum + (score ?? 0), 0) + " / 100" : "COMBINED TOTAL: Pending both assessments");
  return lines.join("\n");
}
