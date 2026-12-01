import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { WeekProgress } from "@/components/workspace/workspace-ui";
import { getCurrentWeekNumber } from "@/lib/duration";
export function InternshipDetails({ placement, href = "/student/placement" }: { placement: { id: string; startDate: Date; status: string; posting: { title: string; durationWeeks: number; county?: string }; industrySupervisor?: { email: string } | null }; href?: string }) {
  return <section className="internship-details"><BriefcaseBusiness size={46} strokeWidth={1.3} /><div><h2>Internship placement</h2><p>This placement is an internship. Logbooks and attachment-supervision forms apply to attachments.</p><p className="muted">{placement.posting.title} · {placement.status.toLowerCase()}</p><WeekProgress current={getCurrentWeekNumber(placement.startDate, placement.posting.durationWeeks)} total={placement.posting.durationWeeks} />{placement.industrySupervisor && <p className="internship-contact">Work supervisor: {placement.industrySupervisor.email}</p>}<Link className="button button--outline" href={href}>View placement details ↗</Link></div></section>;
}
