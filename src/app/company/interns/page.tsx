import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { PageHeader, EmptyState } from "@/components/workspace/workspace-ui";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { formatPlacementDuration } from "@/lib/duration";
import { Badge, placementStatusColor } from "@/components/badge";

export default async function CompanyInternsPage() {
  const { companyId } = await requirePageCompanyStaff();

  const placements = await prisma.placement.findMany({
    where: { companyId },
    include: {
      student: { include: { course: true } },
      posting: true,
      _count: { select: { logbookEntries: { where: { approvalStatus: "PENDING" } } } },
    },
    orderBy: { startDate: "desc" },
  });

  return <main className="workspace-page"><PageHeader title="Meet your next generation." description="Follow your interns’ work, learning, and progress." />
    {placements.length ? <ul className="directory-list">{placements.map((placement) => <li key={placement.id}><Link href={"/company/interns/" + placement.id} className="directory-row"><Avatar name={placement.student.fullName} size={52} /><div><h2>{placement.student.fullName}</h2><p>{placement.posting.title} · {placement.student.course.name}</p><small>{formatPlacementDuration(placement.startDate, placement.endDate)}</small>{placement._count.logbookEntries > 0 && <small className="review-note">{placement._count.logbookEntries} {placement._count.logbookEntries === 1 ? "entry" : "entries"} awaiting review</small>}</div><Badge color={placementStatusColor(placement.status)}>{placement.status}</Badge><ArrowUpRight size={23} /></Link></li>)}</ul> : <EmptyState title="Good things start with an opening." description="Your interns will appear here once their placements are confirmed." href="/company/postings" label="View your postings" />}
  </main>;
}
