import Link from "next/link";
import Image from "next/image";
import { Check, Clock3, LockKeyhole, PenLine } from "lucide-react";
import { LOGBOOK_WEEKS, getWeekDates, getCurrentLogbookWeek, isWeekEditable, readDailyRecords, type LogbookPlacement, type WeeklyRecord } from "@/lib/weekly-logbook";
import { DailyLogbookForm } from "./daily-logbook-form";
import { WeeklySignatureForm } from "./weekly-signature-form";
import { AttachmentEvaluations, type AttachmentAssessmentView } from "@/components/assessment/attachment-evaluations";

type Placement = LogbookPlacement & { logbookEntries: WeeklyRecord[]; industrySupervisor: { email: string } | null; attachmentAssessments?: AttachmentAssessmentView[] };
function status(entry: WeeklyRecord | undefined) {
  return entry?.signedAt ? "Signed" : !entry ? "Not started" : entry.dailyEntries === null ? "Earlier weekly record" : entry.approvalStatus === "REJECTED" ? "Changes requested" : entry.isSubmitted ? "Awaiting signature" : "Draft";
}
export function WeeklyLogbook({ placement, baseHref, viewer, selectedWeek, canSign = false, canGrade = false, signerEmail = "" }: {
  placement: Placement; baseHref: string; viewer: "student" | "company" | "institution"; selectedWeek?: string; canSign?: boolean; canGrade?: boolean; signerEmail?: string;
}) {
  if (placement.posting.type !== "ATTACHMENT") return null;
  const parsedWeek = Number(selectedWeek);
  const weekNumber = Number.isInteger(parsedWeek) && parsedWeek >= 1 && parsedWeek <= LOGBOOK_WEEKS ? parsedWeek : getCurrentLogbookWeek(placement.startDate);
  const entry = placement.logbookEntries.find((record) => record.weekNumber === weekNumber);
  const dates = getWeekDates(placement.startDate, weekNumber);
  const days = readDailyRecords(entry?.dailyEntries);
  const signed = placement.logbookEntries.filter((record) => record.signedAt && record.weekNumber <= LOGBOOK_WEEKS);
  const rated = signed.filter((record) => record.behaviourRating != null);
  const average = rated.length ? (rated.reduce((sum, record) => sum + record.behaviourRating!, 0) / rated.length).toFixed(1) : null;
  const editable = viewer === "student" && placement.status === "ACTIVE" && isWeekEditable(entry ?? null);
  const readableDate = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" });
  return <div className="weekly-logbook">
    <section className="logbook-book-overview" aria-label="Eight-week logbook overview"><div><h2>Eight weeks. Every working day.</h2><p>Monday–Friday records, with one work supervisor signature each week.</p></div><div className="signed-week-total"><strong>{signed.length}<small> / {LOGBOOK_WEEKS}</small></strong><span>weeks signed</span></div></section>
    <nav className="logbook-week-nav" aria-label="Logbook weeks">{Array.from({ length: LOGBOOK_WEEKS }, (_, index) => {
      const number = index + 1; const record = placement.logbookEntries.find((item) => item.weekNumber === number);
      return <Link key={number} href={baseHref + (baseHref.includes("?") ? "&" : "?") + "week=" + number} aria-current={weekNumber === number ? "page" : undefined} aria-label={"Week " + number + ": " + status(record)}><span>Week {number}</span><small>{record?.signedAt ? <Check size={15} /> : record?.isSubmitted && record.dailyEntries !== null ? <Clock3 size={14} /> : <span className="week-nav-dot" />}{record?.signedAt ? "Signed" : record && record.dailyEntries !== null ? record.isSubmitted ? "Submitted" : "Draft" : "—"}</small></Link>;
    })}</nav>
    <div className="logbook-book-layout"><section className="logbook-week-content">
      <div className="logbook-week-heading"><div><h2>Week {weekNumber}</h2><p>{readableDate(dates[0].date)} – {readableDate(dates[4].date)} {dates[4].date.slice(0,4)}</p></div><span className={"week-status" + (entry?.signedAt ? " week-status--signed" : "")}>{entry?.signedAt ? <LockKeyhole size={15} /> : <PenLine size={15} />}{status(entry)}</span></div>
      {entry?.supervisorComment && <div className="supervisor-feedback"><strong>Supervisor’s note</strong><p>{entry.supervisorComment}</p></div>}
      {entry && entry.dailyEntries === null && <div className="legacy-week-note"><h3>Your earlier weekly note</h3><p>{entry.activities}</p><small>{entry.hours} hours recorded. {viewer === "student" ? "Keep this note as a reference while adding your Monday–Friday details below." : "Daily details and a digital signature have not been added to this earlier record yet."}</small></div>}
      {editable ? <DailyLogbookForm key={weekNumber} placementId={placement.id} weekNumber={weekNumber} revision={entry?.revision ?? 0} days={dates.map((date, index) => ({ ...date, activities: days[index]?.activities ?? "", learning: days[index]?.learning ?? "", hours: days[index]?.hours ?? 0 }))} /> : days.length ? <div className="daily-readonly-list">{days.map((day, index) => <section key={day.day} className="daily-readonly-day"><div><h3>{dates[index].label}</h3><small>{readableDate(dates[index].date)}</small><span>{day.hours} hours</span></div><div><h4>Work and activities</h4><p>{day.activities || "No activities recorded yet."}</p>{day.learning && <><h4>What I learned</h4><p>{day.learning}</p></>}</div></section>)}</div> : !entry && <div className="week-not-started"><h3>A fresh page for this week.</h3><p>The student has not saved any daily records for this week yet.</p></div>}
      {entry?.signedAt && <section className="signed-attestation"><div className="signed-attestation__heading"><Check size={21} /><h3>Signed by the work supervisor</h3><LockKeyhole size={17} /></div>{entry.signatureImage ? <div className="signed-image"><Image src={entry.signatureImage} alt={"Signature of " + entry.signatureName} width={380} height={80} unoptimized /></div> : <p className="typed-signature">{entry.signatureName}</p>}<p><strong>{entry.signatureName}</strong><br />{entry.signatureEmail}</p><p>Signed {entry.signedAt.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })} EAT</p>{entry.behaviourRating != null && <div className="signed-behaviour"><strong>Overall behaviour: {entry.behaviourRating}/5</strong>{entry.behaviourComment && <p>{entry.behaviourComment}</p>}</div>}<small>This week is locked. The student, employer, and school see this same signed record.</small></section>}
      {entry && !entry.signedAt && entry.isSubmitted && days.length === 5 && viewer === "company" && canSign && <WeeklySignatureForm entryId={entry.id} revision={entry.revision} email={signerEmail} />}
      {entry && !entry.signedAt && entry.isSubmitted && days.length === 5 && viewer === "student" && <p className="awaiting-signature-note">Submitted. Your work supervisor can now review, rate, and sign this week.</p>}
      {viewer === "company" && !canSign && <p className="awaiting-signature-note">This logbook is visible to your company. {placement.industrySupervisor ? "Only the assigned work supervisor, " + placement.industrySupervisor.email + ", can sign it." : "The school needs to assign a work supervisor before weekly signatures can be added."}</p>}
    </section>
    <aside className="logbook-book-aside"><section className="behaviour-overview"><h2>Overall behaviour</h2><p>Average of the work supervisor’s signed weekly ratings.</p><div className="behaviour-average"><strong>{average ?? "—"}</strong><span>/ 5</span></div><small>{rated.length ? rated.length + " of " + LOGBOOK_WEEKS + " weeks rated" : "Ratings appear after a week is signed."}</small><div className="weekly-behaviour-scores">{Array.from({ length: LOGBOOK_WEEKS }, (_, index) => { const record = signed.find((item) => item.weekNumber === index + 1); return <div key={index}><span>Week {index + 1}</span><strong>{record?.behaviourRating != null ? record.behaviourRating + "/5" : "—"}</strong></div>; })}</div><p className="behaviour-scale">1 Needs improvement<br />3 Meets expectations<br />5 Excellent</p></section>
      <section className="logbook-supervisor-note"><h3>Your work supervisor</h3><p>{placement.industrySupervisor?.email ?? "Not assigned yet"}</p><a href="#attachment-evaluations" className="text-link">Final evaluation &amp; school supervision ↓</a><small>One signature and supervisor comment are required each week. Your school can assign or update the supervisor.</small>{viewer === "institution" && <Link href={"/institution/students/" + placement.studentId} className="text-link">Manage supervisors ↗</Link>}</section>
    </aside></div>
    <AttachmentEvaluations placement={placement} viewer={viewer} canWorkReview={canSign} canSchoolReview={canGrade} accountEmail={signerEmail} />
  </div>;
}
