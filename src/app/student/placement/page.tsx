import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { formatPlacementDuration, getCurrentWeekNumber } from "@/lib/duration";
import { Badge, placementStatusColor } from "@/components/badge";
import { PageHeader, WeekProgress, EmptyState } from "@/components/workspace/workspace-ui";

export default async function StudentPlacementPage() {
  const { profile } = await requirePageStudentProfile();
  const [placements, course] = await Promise.all([
    prisma.placement.findMany({ where: { studentId: profile.id }, include: { company: true, posting: true, academicSupervisor: { select: { email: true } }, industrySupervisor: { select: { email: true } } }, orderBy: { startDate: "desc" } }),
    prisma.course.findUnique({ where: { id: profile.courseId } }),
  ]);
  return <main className="workspace-page"><PageHeader title="Learning, in the real world." description={course?.name ?? "Your placement journey."} />
    {placements.length ? <div className="space-y-8">{placements.map((placement) => <div key={placement.id} className="placement-detail-grid">
      <section className="placement-feature"><div className="placement-feature__top"><span className="organization-mark">{placement.company.name[0]}</span><Badge color={placementStatusColor(placement.status)}>{placement.status}</Badge></div><h2>{placement.company.name}</h2><p>{placement.posting.title}</p><WeekProgress current={getCurrentWeekNumber(placement.startDate, placement.posting.durationWeeks)} total={placement.posting.durationWeeks} dark />{placement.posting.type === "ATTACHMENT" ? <Link href={"/student/logbook?placement=" + placement.id} className="feature-link">Open attachment logbook<ArrowUpRight size={22} /></Link> : <p className="feature-link">Internship placement</p>}</section>
      <section className="placement-info"><h2>The details</h2><dl><div><dt>Time in placement</dt><dd>{formatPlacementDuration(placement.startDate, placement.endDate)}</dd></div><div><dt>Started</dt><dd>{placement.startDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</dd></div><div><dt>Location</dt><dd>{placement.posting.county}</dd></div><div><dt>Academic supervisor</dt><dd>{placement.academicSupervisor?.email ?? "Not assigned yet"}</dd></div><div><dt>Industry supervisor</dt><dd>{placement.industrySupervisor?.email ?? "Not assigned yet"}</dd></div>{placement.endDate && <div><dt>Ended</dt><dd>{placement.endDate.toLocaleDateString("en-GB")}</dd></div>}</dl></section>
    </div>)}</div> : <EmptyState title="Your placement will live here." description="Once a company accepts your application, your institution can confirm your placement. In the meantime, explore what’s open." href="/student/postings" label="Browse opportunities" />}
  </main>;
}
