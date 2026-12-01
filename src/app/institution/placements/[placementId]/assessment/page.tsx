import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { AttachmentEvaluations } from "@/components/assessment/attachment-evaluations";
import { InternshipDetails } from "@/components/placement/internship-details";

export default async function InstitutionPlacementAssessmentPage({ params }: { params: Promise<{ placementId: string }> }) {
  const { institutionId, session } = await requirePageInstitutionStaff();
  const { placementId } = await params;
  const placement = await prisma.placement.findFirst({ where: { id: placementId, institutionId }, include: { student: true, company: true, posting: true, industrySupervisor: { select: { email: true } }, logbookEntries: { select: { weekNumber: true, signedAt: true } }, attachmentAssessments: true, assessments: true } });
  if (!placement) notFound();
  if (placement.posting.type === "INTERNSHIP") return <main className="workspace-page"><PageHeader title="Internship placement." description={placement.student.fullName} /><InternshipDetails placement={placement} href={"/institution/students/" + placement.studentId} /></main>;
  return <main className="workspace-page"><PageHeader title="School supervision & grading." description={placement.student.fullName + " · " + placement.company.name} />
    <div className="assessment-page-actions"><Link href={"/institution/placements/" + placement.id + "/logbook"} className="text-link">View attachment logbook ↗</Link>{(placement.attachmentAssessments.length > 0 || placement.assessments.length > 0) && <a href={"/api/placements/" + placement.id + "/assessment-export"} className="button button--outline">Download assessment</a>}</div>
    <AttachmentEvaluations placement={placement} viewer="institution" canSchoolReview={placement.academicSupervisorId === session.user.id} accountEmail={session.user.email ?? ""} />
  </main>;
}
