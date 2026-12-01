import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { Badge, postingStatusColor } from "@/components/badge";
import { PageHeader, EmptyState } from "@/components/workspace/workspace-ui";

export default async function CompanyPostingsPage() {
  const { companyId } = await requirePageCompanyStaff();
  const postings = await prisma.posting.findMany({ where: { companyId }, include: { _count: { select: { applications: true } } }, orderBy: { createdAt: "desc" } });
  return <main className="workspace-page"><PageHeader title="Open a door." description="Your opportunities, and the people ready to take them." action={<Link href="/company/postings/new" className="button button--primary"><Plus size={18} />Post an opening</Link>} />
    {postings.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Opening</th><th>Duration</th><th>Applicants</th><th>Status</th><th><span className="sr-only">View opening</span></th></tr></thead><tbody>{postings.map((posting) => <tr key={posting.id}><td><Link href={"/company/postings/" + posting.id}><strong>{posting.title}</strong><small>{posting.county} · {posting.type === "INTERNSHIP" ? "Internship" : "Attachment"}</small></Link></td><td>{posting.durationWeeks} weeks</td><td>{posting._count.applications}</td><td><Badge color={postingStatusColor(posting.status)}>{posting.status}</Badge></td><td><Link href={"/company/postings/" + posting.id} aria-label={"View " + posting.title}><ArrowUpRight size={22} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title="Make room for fresh talent." description="Create your first opening and start meeting your next intern." href="/company/postings/new" label="Post an opening" />}
  </main>;
}
