import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { Avatar } from "@/components/avatar";
import { Badge, placementStatusColor } from "@/components/badge";
import { PageHeader, SectionHeading } from "@/components/workspace/workspace-ui";

export default async function InstitutionDashboardPage() {
  const { institutionId } = await requirePageInstitutionStaff();
  const [studentCount, activePlacements, completedPlacements, students] = await Promise.all([
    prisma.studentProfile.count({ where: { institutionId } }),
    prisma.placement.count({ where: { institutionId, status: "ACTIVE" } }),
    prisma.placement.count({ where: { institutionId, status: "COMPLETED" } }),
    prisma.studentProfile.findMany({ where: { institutionId }, include: { course: true, placements: { include: { company: true }, orderBy: { createdAt: "desc" } } }, orderBy: { fullName: "asc" } }),
  ]);
  const courses = new Map<string, { name: string; total: number; placed: number }>();
  for (const student of students) {
    const course = courses.get(student.course.id) ?? { name: student.course.name, total: 0, placed: 0 };
    course.total++; if (student.placements.length) course.placed++; courses.set(student.course.id, course);
  }
  return <main className="workspace-page">
    <PageHeader title="Every student, a next step." description="Follow their progress from classroom to workplace." action={<Link href="/institution/students" className="button button--outline">View students<ArrowUpRight size={20} /></Link>} />
    <div className="workspace-stat-strip">{[{ label: "Students", value: studentCount }, { label: "Active placements", value: activePlacements }, { label: "Completed placements", value: completedPlacements }].map((stat) => <Link href="/institution/students" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span><ArrowUpRight size={20} /></Link>)}</div>
    <div className="institution-dashboard-grid"><section>
      <SectionHeading title="Your students" href="/institution/students" />
      <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Student</th><th>Placement</th><th><span className="sr-only">View student</span></th></tr></thead><tbody>{students.slice(0, 5).map((student) => { const placement = student.placements[0]; return <tr key={student.id}><td><Link className="person-cell" href={"/institution/students/" + student.id}><Avatar name={student.fullName} size={38} /><span><strong>{student.fullName}</strong><small>{student.course.name} · Year {student.yearOfStudy}</small></span></Link></td><td>{placement ? <><Badge color={placementStatusColor(placement.status)}>{placement.status}</Badge><small>{placement.company.name}</small></> : <span className="muted">Finding a placement</span>}</td><td><Link href={"/institution/students/" + student.id} aria-label={"View " + student.fullName}><ArrowUpRight size={21} /></Link></td></tr>; })}</tbody></table>{!students.length && <p className="table-empty">Students will appear here when they join your institution.</p>}</div>
    </section><section className="course-overview"><SectionHeading title="Placement by course" highlight /><p>Students with a recorded placement.</p>{Array.from(courses.values()).sort((a,b) => b.total - a.total).map((course) => <div className="course-progress" key={course.name}><h3>{course.name}</h3><p>{course.placed} of {course.total} placed</p><div role="progressbar" aria-label={course.name + " placement rate"} aria-valuenow={course.placed} aria-valuemin={0} aria-valuemax={course.total}><span style={{ width: Math.round(course.placed / course.total * 100) + "%" }} /></div></div>)}<Link href="/institution/partnerships" className="button button--outline">Build a partnership<ArrowUpRight size={18} /></Link></section></div>
  </main>;
}
