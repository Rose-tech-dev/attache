import Link from "next/link";
import { ClipboardCheck, GraduationCap } from "lucide-react";
import { evaluationCriteria, type EvaluationType } from "@/lib/attachment-rubric";
import { workEvaluationReady } from "@/lib/attachment-evaluation";
import { AttachmentEvaluationForm } from "./attachment-evaluation-form";

export type AttachmentAssessmentView = { id: string; assessorType: EvaluationType; rubricScores: unknown; totalScore: number; observations: string | null; comments: string; assessedOn: Date | null; assessorName: string; assessorEmail: string; revision: number; submittedAt: Date };
type Props = {
  placement: { id: string; studentId: string; status: string; logbookEntries: { weekNumber: number; signedAt: Date | null }[]; attachmentAssessments?: AttachmentAssessmentView[] } | null;
  viewer: "student" | "company" | "institution"; canWorkReview?: boolean; canSchoolReview?: boolean; accountEmail?: string;
};
export function AttachmentEvaluations({ placement, viewer, canWorkReview = false, canSchoolReview = false, accountEmail = "" }: Props) {
  const work = placement?.attachmentAssessments?.find((record) => record.assessorType === "INDUSTRY");
  const school = placement?.attachmentAssessments?.find((record) => record.assessorType === "ACADEMIC");
  const ready = placement ? workEvaluationReady(placement) : false;
  function report(type: EvaluationType, record: AttachmentAssessmentView | undefined) {
    const canEdit = !!placement && (type === "INDUSTRY" ? canWorkReview : canSchoolReview);
    const title = type === "INDUSTRY" ? "Final work-supervisor evaluation" : "School supervision";
    return <section className={"evaluation-panel evaluation-panel--" + type.toLowerCase()} key={type}>
      <h3>{type === "INDUSTRY" ? <ClipboardCheck size={24} /> : <GraduationCap size={25} />}{title}</h3>
      <p className="evaluation-intro">{type === "INDUSTRY" ? "Completed at the end of the attachment, covering behaviour, workplace dressing and other conduct." : "The assigned school assessor records what they observed, adds comments, and grades the supervision."}</p>
      {record && <div className="evaluation-submitted"><strong>Submitted grade: {record.totalScore} / 50</strong><p>{record.assessorName} · {record.assessorEmail}</p><small>{record.submittedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" })}</small></div>}
      {canEdit ? <AttachmentEvaluationForm placementId={placement!.id} type={type} accountEmail={accountEmail} disabled={type === "INDUSTRY" && !ready} disabledReason="This final form unlocks when all eight weeks are signed or the school marks the attachment complete." existing={record ? { rubricScores: record.rubricScores as Record<string, number>, comments: record.comments, observations: record.observations, assessorName: record.assessorName, assessedOn: record.assessedOn?.toISOString().slice(0,10) ?? null, revision: record.revision } : null} /> : <>
        <div className="evaluation-readonly-rubric">{evaluationCriteria(type).map((criterion) => <div key={criterion.key}><span>{criterion.label}</span><strong>{record ? (record.rubricScores as Record<string, number>)[criterion.key] : "—"} / {type === "INDUSTRY" ? 5 : 10}</strong></div>)}</div>
        {record?.assessedOn && <p className="evaluation-visit">Supervision date: {record.assessedOn.toLocaleDateString("en-GB", { timeZone: "Africa/Nairobi" })}</p>}
        {record?.observations && <div className="evaluation-observations"><h4>Assessor’s observations</h4><p>{record.observations}</p></div>}
        {record?.comments ? <div className="evaluation-observations"><h4>{type === "INDUSTRY" ? "Supervisor’s comment" : "Assessor’s comment and guidance"}</h4><p>{record.comments}</p></div> : <p className="evaluation-pending">{type === "INDUSTRY" ? "The assigned work supervisor will complete this evaluation at the end of the attachment." : "School supervision observations and grades have not been submitted yet."}</p>}
      </>}
      {viewer === "institution" && placement && !canEdit && <Link className="text-link evaluation-manage-link" href={"/institution/students/" + placement.studentId}>Manage assigned assessors ↗</Link>}
    </section>;
  }
  return <section className="attachment-evaluations" id="attachment-evaluations"><div className="workspace-section-heading"><h2>Final evaluation &amp; school supervision</h2></div><p className="attachment-evaluations__intro">The conduct checklist and school supervision record sit at the end of this attachment logbook.</p><div className="attachment-evaluation-grid">{report("INDUSTRY", work)}{report("ACADEMIC", school)}</div></section>;
}
