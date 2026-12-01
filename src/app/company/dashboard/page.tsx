import Link from "next/link";
import { ArrowUpRight, Plus, Files, Handshake } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { getCurrentWeekNumber } from "@/lib/duration";
import { Badge, postingStatusColor } from "@/components/badge";
import { Avatar } from "@/components/avatar";
import { PageHeader, SectionHeading, WeekProgress } from "@/components/workspace/workspace-ui";

export default async function CompanyDashboardPage() {
  const { companyId } = await requirePageCompanyStaff();
  const [openPostings, pendingApplicants, activeInterns, postings, intern] = await Promise.all([
    prisma.posting.count({ where: { companyId, status: "OPEN" } }),
    prisma.application.count({ where: { status: "APPLIED", posting: { companyId } } }),
    prisma.placement.count({ where: { companyId, status: "ACTIVE" } }),
    prisma.posting.findMany({ where: { companyId }, include: { _count: { select: { applications: true } } }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.placement.findFirst({ where: { companyId, status: "ACTIVE" }, include: { student: { include: { institution: true } }, posting: true }, orderBy: { startDate: "desc" } }),
  ]);
  return <main className="workspace-page">
    <PageHeader title="Your hiring desk." description="Keep an eye on your openings and your students." action={<Link href="/company/postings/new" className="button button--primary"><Plus size={19} />Post an opening</Link>} />
    <div className="workspace-stat-strip">{[{ label: "Open postings", value: openPostings, href: "/company/postings" }, { label: "Awaiting review", value: pendingApplicants, href: "/company/postings" }, { label: "Active placements", value: activeInterns, href: "/company/interns" }].map((stat) => <Link key={stat.label} href={stat.href}><strong>{stat.value}</strong><span>{stat.label}</span><ArrowUpRight size={20} /></Link>)}</div>
    <div className="company-dashboard-grid"><div>
      <SectionHeading title="Your openings" href="/company/postings" />
      <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Opening</th><th>Applicants</th><th>Status</th><th><span className="sr-only">View opening</span></th></tr></thead><tbody>{postings.map((posting) => <tr key={posting.id}><td><Link href={"/company/postings/" + posting.id}><strong>{posting.title}</strong><small>{posting.county} · {posting.durationWeeks} weeks</small></Link></td><td>{posting._count.applications}</td><td><Badge color={postingStatusColor(posting.status)}>{posting.status}</Badge></td><td><Link href={"/company/postings/" + posting.id} aria-label={"View " + posting.title}><ArrowUpRight size={21} /></Link></td></tr>)}</tbody></table>{!postings.length && <p className="table-empty">Post an opening to start receiving applications.</p>}</div>
      <section className="quick-actions"><SectionHeading title="Keep things moving" /><Link href="/company/postings"><Files size={23} strokeWidth={1.5} /><span><strong>Review applications</strong><small>See who is interested in your openings.</small></span><ArrowUpRight size={21} /></Link><Link href="/company/partnerships"><Handshake size={23} strokeWidth={1.5} /><span><strong>Manage partnerships</strong><small>Connect with training institutions.</small></span><ArrowUpRight size={21} /></Link></section>
    </div><section className="intern-spotlight"><h2>Placement spotlight</h2>{intern ? <><Avatar name={intern.student.fullName} size={70} /><h3>{intern.student.fullName}</h3><p>{intern.posting.title}</p><small>{intern.student.institution.name}</small><WeekProgress current={getCurrentWeekNumber(intern.startDate, intern.posting.durationWeeks)} total={intern.posting.durationWeeks} /><Link href={"/company/interns/" + intern.id} className="button button--primary">{intern.posting.type === "ATTACHMENT" ? "View attachment logbook" : "View internship"}<ArrowUpRight size={19} /></Link></> : <><p>Make room for someone’s first big step.</p><Link href="/company/postings/new" className="button button--primary">Create an opening<ArrowUpRight size={19} /></Link></>}</section></div>
  </main>;
}
