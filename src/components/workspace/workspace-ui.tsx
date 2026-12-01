import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="workspace-page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}
export function SectionHeading({ title, href, linkLabel = "View all", highlight = false }: { title: string; href?: string; linkLabel?: string; highlight?: boolean }) {
  return <div className="workspace-section-heading"><h2>{highlight ? <span className="highlight">{title}</span> : title}</h2>{href && <Link href={href}>{linkLabel}<ArrowUpRight size={17} aria-hidden="true" /></Link>}</div>;
}
export function WeekProgress({ current, total, dark = false }: { current: number; total: number; dark?: boolean }) {
  return <div className={"week-progress" + (dark ? " week-progress--dark" : "")}>
    <div className="week-progress__label"><span>Week <strong>{current}</strong> of {total}</span><span>{Math.min(100, Math.round(current / total * 100))}%</span></div>
    <div className="week-progress__bar" role="progressbar" aria-label="Placement progress" aria-valuenow={current} aria-valuemin={0} aria-valuemax={total}>
      {Array.from({ length: Math.min(total, 24) }, (_, i) => <span key={i} className={i < Math.ceil(current / total * Math.min(total, 24)) ? "is-complete" : undefined} />)}
    </div>
  </div>;
}
export function OpportunityRow({ posting }: { posting: { id: string; title: string; county: string; durationWeeks: number; stipend: number | null; company: { name: string } } }) {
  return <Link href={"/student/postings/" + posting.id} className="opportunity-row">
    <span className="organization-mark" aria-hidden="true">{posting.company.name[0]}</span>
    <span className="opportunity-row__copy"><strong>{posting.title}</strong><span>{posting.company.name} · {posting.county}</span><small>{posting.durationWeeks} weeks · {posting.stipend ? "KES " + posting.stipend.toLocaleString() + "/mo" : "Unpaid"}</small></span>
    <ArrowUpRight className="row-arrow" size={23} aria-hidden="true" />
  </Link>;
}
export function EmptyState({ title, description, href, label }: { title: string; description: string; href?: string; label?: string }) {
  return <div className="workspace-empty"><h2>{title}</h2><p>{description}</p>{href && <Link href={href} className="button button--outline">{label}<ArrowUpRight size={18} /></Link>}</div>;
}
