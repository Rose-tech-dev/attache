"use client";

import { useActionState, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { evaluationCriteria, type EvaluationType } from "@/lib/attachment-rubric";
import { submitWorkEvaluationAction, submitSchoolSupervisionAction } from "@/lib/actions/attachment-evaluation";
import type { EvaluationResult } from "@/lib/attachment-evaluation";

export type EvaluationValues = { rubricScores: Record<string, number>; comments: string; observations: string | null; assessorName: string; assessedOn: string | null; revision: number };
export function AttachmentEvaluationForm({ placementId, type, existing, disabled = false, disabledReason, accountEmail }: { placementId: string; type: EvaluationType; existing?: EvaluationValues | null; disabled?: boolean; disabledReason?: string; accountEmail: string }) {
  const [state, action, pending] = useActionState<EvaluationResult, FormData>(type === "INDUSTRY" ? submitWorkEvaluationAction : submitSchoolSupervisionAction, {});
  const criteria = evaluationCriteria(type);
  const [scores, setScores] = useState<Record<string, string>>(() => Object.fromEntries(criteria.map((criterion) => [criterion.key, existing ? String(existing.rubricScores[criterion.key] ?? "") : ""])));
  const [name, setName] = useState(existing?.assessorName ?? "");
  const [comments, setComments] = useState(existing?.comments ?? "");
  const [observations, setObservations] = useState(existing?.observations ?? "");
  const [visitDate, setVisitDate] = useState(existing?.assessedOn ?? "");
  const prefix = type.toLowerCase();
  const max = type === "INDUSTRY" ? 5 : 10;
  const complete = criteria.every((criterion) => scores[criterion.key] !== "" && Number.isFinite(Number(scores[criterion.key])));
  const total = complete ? criteria.reduce((sum, criterion) => sum + Number(scores[criterion.key]), 0) : null;
  const error = (key: string) => state.fieldErrors?.[key]?.[0];
  return <form action={action} className="attachment-evaluation-form" noValidate onReset={(event) => event.preventDefault()}>
    <input type="hidden" name="placementId" value={placementId} /><input type="hidden" name="revision" value={existing?.revision ?? 0} />
    {disabled && <p className="evaluation-locked">{disabledReason}</p>}
    {state.error && <p className="form-message form-message--error" role="alert">{state.error}</p>}{state.success && <p className="form-message form-message--success" role="status">{state.success}</p>}
    <fieldset disabled={disabled || pending}><legend className="sr-only">{type === "INDUSTRY" ? "Final work-supervisor conduct evaluation" : "School supervision observations and grading"}</legend>
      <label className="field-label block" htmlFor={prefix + "-assessorName"}>{type === "INDUSTRY" ? "Work supervisor’s full name" : "School assessor’s full name"}</label><input id={prefix + "-assessorName"} name="assessorName" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} className="field-input" autoComplete="name" />{error("assessorName") && <p className="field-error" role="alert">{error("assessorName")}</p>}
      <p className="signature-account">Submitting as {accountEmail}</p>
      {type === "ACADEMIC" && <><label className="field-label block" htmlFor="academic-assessedOn">Supervision date</label><input id="academic-assessedOn" name="assessedOn" type="date" value={visitDate} onChange={(event) => setVisitDate(event.target.value)} className="field-input" />{error("assessedOn") && <p className="field-error" role="alert">{error("assessedOn")}</p>}<label className="field-label block" htmlFor="academic-observations">What did you observe during the assessment?</label><textarea id="academic-observations" name="observations" rows={5} value={observations} onChange={(event) => setObservations(event.target.value)} maxLength={4000} className="field-input" placeholder="Describe the work observed, skills demonstrated, learning progress, and any concerns." />{error("observations") && <p className="field-error" role="alert">{error("observations")}</p>}</>}
      <p className="evaluation-scale">{type === "INDUSTRY" ? "Rate each area from 1 to 5. 1 Needs improvement · 3 Meets expectations · 5 Excellent." : "Grade each area from 0 to 10. The five grades add up to a school supervision score out of 50."}</p>
      <div className="evaluation-rubric">{criteria.map((criterion, index) => <div key={criterion.key} className="evaluation-criterion"><div><label htmlFor={prefix + "-" + criterion.key}>{index + 1}. {criterion.label}</label><p>{criterion.description}</p>{error(criterion.key) && <p className="field-error" role="alert">{error(criterion.key)}</p>}</div><select id={prefix + "-" + criterion.key} name={criterion.key} value={scores[criterion.key]} onChange={(event) => setScores((current) => ({ ...current, [criterion.key]: event.target.value }))} className="field-input" aria-label={criterion.label}><option value="">Select</option>{Array.from({ length: type === "INDUSTRY" ? 5 : 11 }, (_, i) => type === "INDUSTRY" ? i + 1 : i).map((value) => <option key={value} value={value}>{value} / {max}</option>)}</select></div>)}</div>
      <p className="evaluation-total">Total grade <strong>{total ?? "—"} / 50</strong></p>
      <label className="field-label block" htmlFor={prefix + "-comments"}>{type === "INDUSTRY" ? "Final supervisor comment" : "School assessor’s comment and guidance"}</label><textarea id={prefix + "-comments"} name="comments" rows={4} maxLength={2000} value={comments} onChange={(event) => setComments(event.target.value)} className="field-input" />{error("comments") && <p className="field-error" role="alert">{error("comments")}</p>}
      <button type="submit" className="button button--primary" disabled={disabled || pending}>{pending ? "Saving…" : existing ? "Update assessment" : type === "INDUSTRY" ? "Submit final evaluation" : "Save school supervision"}<ArrowUpRight size={18} /></button>
    </fieldset>
  </form>;
}
