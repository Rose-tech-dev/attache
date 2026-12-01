import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { WithdrawButton } from "@/components/postings/withdraw-button";
import { Badge, applicationStatusColor } from "@/components/badge";
import { PageHeader, EmptyState } from "@/components/workspace/workspace-ui";

export default async function StudentApplicationsPage() {
  const { profile } = await requirePageStudentProfile();
  const applications = await prisma.application.findMany({ where: { studentId: profile.id }, include: { posting: { include: { company: true } } }, orderBy: { appliedAt: "desc" } });
  return <main className="workspace-page">
    <PageHeader title="Your next chapter is in motion." description="Keep track of the opportunities you’ve applied for." action={<Link href="/student/postings" className="button button--outline">Browse opportunities<ArrowUpRight size={19} /></Link>} />
    {applications.length ? <ul className="application-rows">{applications.map((application) => <li key={application.id}>
      <div className="application-row__header"><div className="application-row__identity"><span className="organization-mark">{application.posting.company.name[0]}</span><div><Link href={"/student/postings/" + application.postingId}><h2>{application.posting.title}</h2></Link><p>{application.posting.company.name} · {application.posting.county}</p></div></div><Badge color={applicationStatusColor(application.status)}>{application.status}</Badge></div>
      <div className="application-row__footer"><p>Applied {application.appliedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>{(application.status === "APPLIED" || application.status === "SHORTLISTED") ? <WithdrawButton applicationId={application.id} /> : <Link href={"/student/postings/" + application.postingId} className="text-link">View opening</Link>}</div>
    </li>)}</ul> : <EmptyState title="An open door is waiting." description="Find an attachment or internship that fits your interests. Your applications will appear here." href="/student/postings" label="Explore opportunities" />}
  </main>;
}
