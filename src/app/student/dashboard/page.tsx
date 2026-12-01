import Link from "next/link";
import { ArrowUpRight, BookOpenText, BriefcaseBusiness } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { Badge, applicationStatusColor } from "@/components/badge";
import { getCurrentWeekNumber } from "@/lib/duration";
import { PageHeader, SectionHeading, OpportunityRow, WeekProgress, EmptyState } from "@/components/workspace/workspace-ui";

export default async function StudentDashboardPage() {
  const { profile } = await requirePageStudentProfile();
  const [activePlacement, recentApplications, allApplications] = await Promise.all([
    prisma.placement.findFirst({ where: { studentId: profile.id, status: "ACTIVE" }, include: { company: true, posting: true, logbookEntries: { select: { weekNumber: true } } } }),
    prisma.application.findMany({ where: { studentId: profile.id }, include: { posting: { include: { company: true } } }, orderBy: { appliedAt: "desc" }, take: 3 }),
    prisma.application.findMany({ where: { studentId: profile.id }, select: { postingId: true } }),
  ]);
  const recommended = await prisma.posting.findMany({ where: { status: "OPEN", id: { notIn: allApplications.map((item) => item.postingId) } }, include: { company: true }, orderBy: { createdAt: "desc" }, take: 3 });
  const week = activePlacement ? getCurrentWeekNumber(activePlacement.startDate, activePlacement.posting.durationWeeks) : 0;
  const isInternship = activePlacement?.posting.type === "INTERNSHIP";
  const due = activePlacement && activePlacement.posting.type === "ATTACHMENT" && !activePlacement.logbookEntries.some((entry) => entry.weekNumber === week);
  return <main className="workspace-page">
    <PageHeader title={"Welcome, " + profile.fullName.split(" ")[0] + "."} description="Here’s where you left off." action={<Link href="/student/postings" className="button button--outline">Browse opportunities<ArrowUpRight size={20} /></Link>} />
    <div className="student-dashboard-top">
      {activePlacement ? <section className="placement-feature">
        <div className="placement-feature__top"><span className="organization-mark">{activePlacement.company.name[0]}</span><span className="quiet-label">Current placement</span></div>
        <h2>{activePlacement.company.name}</h2><p>{activePlacement.posting.title}</p>
        <WeekProgress current={week} total={activePlacement.posting.durationWeeks} dark />
        <Link href="/student/placement" className="feature-link">View placement<ArrowUpRight size={23} aria-hidden="true" /></Link>
      </section> : <EmptyState title="Your next chapter starts here." description="Explore open attachments and internships, and find a place to put your skills to work." href="/student/postings" label="Find an opportunity" />}
      <section className="logbook-feature">{isInternship ? <BriefcaseBusiness size={64} strokeWidth={1.1} aria-hidden="true" /> : <BookOpenText size={64} strokeWidth={1.1} aria-hidden="true" />}<h2>{isInternship ? "Your internship" : "Attachment logbook"}</h2>
        <strong>{isInternship ? "Keep your placement in view." : activePlacement ? activePlacement.logbookEntries.length + " weeks recorded" : "A place for your progress"}</strong>
        <p>{isInternship ? "Your placement details, contacts, and progress, all together." : activePlacement ? "Keep your learning on the record." : "Preview it now. Filling opens after attachment approval."}</p>
        <Link href={isInternship ? "/student/placement" : "/student/logbook"} className="button button--primary">{isInternship ? "View internship details" : activePlacement ? due ? "Write this week’s entry" : "Open your logbook" : "Explore your logbook"}<ArrowUpRight size={19} /></Link>
      </section>
    </div>
    <div className="student-dashboard-bottom">
      <section><SectionHeading title="Opportunities to explore" highlight href="/student/postings" linkLabel="Browse all" />
        {recommended.length ? <ul className="opportunity-rows">{recommended.map((posting) => <li key={posting.id}><OpportunityRow posting={posting} /></li>)}</ul> : <p className="muted">No new open postings right now. Check back soon.</p>}
      </section>
      <section><SectionHeading title="My applications" href="/student/applications" linkLabel="See all" />
        {recentApplications.length ? <ul className="application-overview">{recentApplications.map((application) => <li key={application.id}><p className="application-overview__company">{application.posting.company.name}</p><Link href={"/student/postings/" + application.postingId}><h3>{application.posting.title}</h3></Link><Badge color={applicationStatusColor(application.status)}>{application.status}</Badge>
          <div className="application-milestones"><span className="is-done"><i />Applied</span><span className={["SHORTLISTED", "ACCEPTED", "REJECTED"].includes(application.status) ? "is-done" : ""}><i />{application.status === "REJECTED" ? "Reviewed" : "In review"}</span><span className={["ACCEPTED", "REJECTED", "WITHDRAWN"].includes(application.status) ? "is-done" : ""}><i />{application.status === "ACCEPTED" ? "Accepted" : application.status === "REJECTED" ? "Not selected" : application.status === "WITHDRAWN" ? "Withdrawn" : "Decision"}</span></div>
        </li>)}</ul> : <p className="muted">Your applications will appear here once you apply.</p>}
      </section>
    </div>
  </main>;
}
