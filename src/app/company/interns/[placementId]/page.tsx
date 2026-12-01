import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { WeeklyLogbook } from "@/components/logbook/weekly-logbook";
import { InternshipDetails } from "@/components/placement/internship-details";

export default async function CompanyInternDetailPage({ params, searchParams }: { params: Promise<{ placementId: string }>; searchParams: Promise<{ week?: string }> }) {
  const { companyId, session } = await requirePageCompanyStaff();
  const [{ placementId }, query] = await Promise.all([params, searchParams]);
  const placement = await prisma.placement.findFirst({
    where: { id: placementId, companyId },
    include: { student: { include: { course: true, institution: true } }, posting: true, industrySupervisor: { select: { email: true } }, logbookEntries: { orderBy: { weekNumber: "asc" } }, attachmentAssessments: true },
  });
  if (!placement) notFound();
  if (placement.posting.type === "INTERNSHIP") return <main className="workspace-page"><PageHeader title={placement.student.fullName + "’s internship."} description={placement.posting.title + " · " + placement.student.institution.name} /><InternshipDetails placement={placement} href="/company/interns" /></main>;
  return <main className="workspace-page"><PageHeader title={placement.student.fullName + "’s attachment."} description={placement.posting.title + " · " + placement.student.institution.name} />
    <WeeklyLogbook placement={placement} baseHref={"/company/interns/" + placement.id} viewer="company" selectedWeek={query.week} canSign={placement.industrySupervisorId === session.user.id} signerEmail={session.user.email ?? ""} />
  </main>;
}
