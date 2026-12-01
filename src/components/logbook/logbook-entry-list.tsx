import { LogbookReviewControls } from "@/components/logbook/logbook-review-controls";
import { Badge, approvalStatusColor } from "@/components/badge";

type Entry = { id: string; weekNumber: number; dateFrom: Date; dateTo: Date; activities: string; hours: number; approvalStatus: string; supervisorComment: string | null };
export function LogbookEntryList({ entries, canReview = false }: { entries: Entry[]; canReview?: boolean }) {
  if (!entries.length) return <p className="muted">Your story starts with your first entry.</p>;
  return <ul className="logbook-history">{entries.map((entry) => <li key={entry.id}>
    <div className="logbook-history__heading"><h3>Week {entry.weekNumber}</h3><Badge color={approvalStatusColor(entry.approvalStatus)}>{entry.approvalStatus}</Badge></div><p className="logbook-history__date">{entry.dateFrom.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – {entry.dateTo.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {entry.hours} hours</p>
    <p className="logbook-history__activities">{entry.activities}</p>{entry.supervisorComment && <p className="logbook-history__comment"><strong>Supervisor’s note</strong><br />{entry.supervisorComment}</p>}
    {canReview && entry.approvalStatus === "PENDING" && <LogbookReviewControls entryId={entry.id} />}
  </li>)}</ul>;
}
