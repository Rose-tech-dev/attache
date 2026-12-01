import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { WeeklyLogbook } from "@/components/logbook/weekly-logbook";
import { InternshipDetails } from "@/components/placement/internship-details";

export default async function InstitutionPlacementLogbookPage({ params, searchParams }: { params: Promise<{ placementId: string }>; searchParams: Promise<{ week?: string }> }) {
  const { institutionId, session } = await requirePageInstitutionStaff();
  const [{ placementId }, query] = await Promise.all([params, searchParams]);
  const placement = await prisma.placement.findFirst({ where: { id: placementId, institutionId }, include: { student: true, company: true, posting: true, industrySupervisor: { select: { email: true } }, logbookEntries: { orderBy: { weekNumber: "asc" } }, attachmentAssessments: true } });
  if (!placement) notFound();
  if (placement.posting.type === "INTERNSHIP") return <main className="workspace-page"><PageHeader title={placement.student.fullName + "’s internship."} description={placement.company.name} /><InternshipDetails placement={placement} href={"/institution/students/" + placement.studentId} /></main>;
  return <main className="workspace-page"><PageHeader title={placement.student.fullName + "’s attachment."} description={placement.posting.title + " at " + placement.company.name} /><WeeklyLogbook placement={placement} baseHref={"/institution/placements/" + placement.id + "/logbook"} viewer="institution" selectedWeek={query.week} canGrade={placement.academicSupervisorId === session.user.id} signerEmail={session.user.email ?? ""} /></main>;
}
