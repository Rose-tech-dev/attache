import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { KENYAN_COUNTIES } from "@/lib/constants";
import { PageHeader, OpportunityRow, EmptyState } from "@/components/workspace/workspace-ui";
import type { Prisma } from "@/generated/prisma/client";

const PAGE_SIZE = 10;

type SearchParams = {
  q?: string;
  field?: string;
  county?: string;
  type?: string;
  maxDuration?: string;
  page?: string;
};

export default async function StudentPostingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePageStudentProfile();
  const params = await searchParams;

  const page = Math.max(1, Number(params.page) || 1);
  const where: Prisma.PostingWhereInput = { status: "OPEN" };

  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.field) {
    where.relevantFields = { has: params.field };
  }
  if (params.county) {
    where.county = params.county;
  }
  if (params.type === "ATTACHMENT" || params.type === "INTERNSHIP") {
    where.type = params.type;
  }
  if (params.maxDuration) {
    where.durationWeeks = { lte: Number(params.maxDuration) };
  }

  const [postings, total, allFields] = await Promise.all([
    prisma.posting.findMany({
      where,
      include: { company: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.posting.count({ where }),
    prisma.posting.findMany({ where: { status: "OPEN" }, select: { relevantFields: true } }),
  ]);

  const fieldOptions = Array.from(new Set(allFields.flatMap((p) => p.relevantFields))).sort();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(targetPage: number): string {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.field) query.set("field", params.field);
    if (params.county) query.set("county", params.county);
    if (params.type) query.set("type", params.type);
    if (params.maxDuration) query.set("maxDuration", params.maxDuration);
    query.set("page", String(targetPage));
    return `/student/postings?${query.toString()}`;
  }

  return <main className="workspace-page">
    <PageHeader title="Find your next step." description="Good experience starts with the right opportunity." />
    <div className="browse-layout">
      <form method="get" className="browse-filter">
        <div className="browse-filter__heading"><h2>Refine your search</h2><Link href="/student/postings">Reset</Link></div>
        <label>Search<div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" /><input type="search" name="q" defaultValue={params.q ?? ""} placeholder="Role or keyword" className="field-input !pl-9" /></div></label>
        <label>Field of study<select name="field" defaultValue={params.field ?? ""} className="field-input"><option value="">Any field</option>{fieldOptions.map((field) => <option key={field} value={field}>{field}</option>)}</select></label>
        <label>County<select name="county" defaultValue={params.county ?? ""} className="field-input"><option value="">Any county</option>{KENYAN_COUNTIES.map((county) => <option key={county} value={county}>{county}</option>)}</select></label>
        <label>Opportunity type<select name="type" defaultValue={params.type ?? ""} className="field-input"><option value="">Any type</option><option value="INTERNSHIP">Internship</option><option value="ATTACHMENT">Attachment</option></select></label>
        <label>Maximum duration<input type="number" name="maxDuration" min={1} max={104} placeholder="Number of weeks" defaultValue={params.maxDuration ?? ""} className="field-input" /></label>
        <button type="submit" className="button button--primary">Apply filters<Search size={17} /></button>
      </form>
      <section className="browse-results" aria-label="Search results"><p className="browse-result-count">{total} open opportunit{total === 1 ? "y" : "ies"}{params.q ? " for “" + params.q + "”" : ""}</p>
        {postings.length ? <ul className="opportunity-rows">{postings.map((posting) => <li key={posting.id}><OpportunityRow posting={posting} /></li>)}</ul> : <EmptyState title="Nothing here just yet." description="Try a different keyword or widen your filters." href="/student/postings" label="Clear filters" />}
        {totalPages > 1 && <nav className="pagination" aria-label="Search pages">{page > 1 ? <Link href={pageHref(page - 1)}>← Previous</Link> : <span />}<span>Page {page} of {totalPages}</span>{page < totalPages ? <Link href={pageHref(page + 1)}>Next →</Link> : <span />}</nav>}
      </section>
    </div>
  </main>;
}
