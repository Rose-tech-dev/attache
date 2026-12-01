import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { WeeklyLogbook } from "@/components/logbook/weekly-logbook";
import { LogbookPreview } from "@/components/logbook/logbook-preview";
import { InternshipDetails } from "@/components/placement/internship-details";

export default async function StudentLogbookPage({ searchParams }: { searchParams: Promise<{ week?: string; placement?: string }> }) {
  const { profile } = await requirePageStudentProfile();
  const query = await searchParams;
  const include = { company: true, posting: true, industrySupervisor: { select: { email: true } }, logbookEntries: { orderBy: { weekNumber: "asc" as const } }, attachmentAssessments: true } as const;
  const placement = await prisma.placement.findFirst({ where: { studentId: profile.id, ...(query.placement ? { id: query.placement } : { posting: { type: "ATTACHMENT" as const } }) }, orderBy: [{ status: "asc" }, { startDate: "desc" }], include });
  if (placement?.posting.type === "INTERNSHIP") return <main className="workspace-page"><PageHeader title="Your internship." description={placement.company.name} /><InternshipDetails placement={placement} /></main>;
  if (!placement) {
    const internship = await prisma.placement.findFirst({ where: { studentId: profile.id, status: "ACTIVE", posting: { type: "INTERNSHIP" } }, include: { posting: true, industrySupervisor: { select: { email: true } } } });
    if (internship) return <main className="workspace-page"><PageHeader title="Your internship." description="Your placement information is available under My placement." /><InternshipDetails placement={internship} /></main>;
    return <main className="workspace-page"><PageHeader title="Attachment logbook." description="Explore your attachment logbook before your placement begins." /><LogbookPreview selectedWeek={query.week} /></main>;
  }
  return <main className="workspace-page"><PageHeader title="Your attachment logbook." description={placement.posting.title + " at " + placement.company.name} /><WeeklyLogbook placement={placement} baseHref={"/student/logbook?placement=" + placement.id} viewer="student" selectedWeek={query.week} /></main>;
}
