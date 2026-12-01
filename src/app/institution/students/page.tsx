import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { PageHeader, EmptyState } from "@/components/workspace/workspace-ui";
import { Badge, placementStatusColor } from "@/components/badge";
import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { formatPlacementDuration } from "@/lib/duration";

export default async function InstitutionStudentsPage() {
  const { institutionId } = await requirePageInstitutionStaff();

  const students = await prisma.studentProfile.findMany({
    where: { institutionId },
    include: {
      course: true,
      placements: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { company: true },
      },
    },
    orderBy: { fullName: "asc" },
  });

  return <main className="workspace-page"><PageHeader title="Their journey, in view." description="Every student and the experience they’re building." />
    {students.length ? <ul className="directory-list">{students.map((student) => { const placement = student.placements[0]; return <li key={student.id}><Link href={"/institution/students/" + student.id} className="directory-row"><Avatar name={student.fullName} size={52} /><div><h2>{student.fullName}</h2><p>{student.course.name} · Year {student.yearOfStudy}</p><small>{placement ? placement.company.name + " · " + formatPlacementDuration(placement.startDate, placement.endDate) : "Finding a placement"}</small></div>{placement && <Badge color={placementStatusColor(placement.status)}>{placement.status}</Badge>}<ArrowUpRight size={23} /></Link></li>; })}</ul> : <EmptyState title="Ready for your students." description="Students who join your institution will appear here." />}
  </main>;
}
