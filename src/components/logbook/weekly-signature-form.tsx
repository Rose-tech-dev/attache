"use client";

import { useActionState, useState } from "react";
import { PenLine, ArrowUpRight } from "lucide-react";
import { reviewWeeklyLogbookAction } from "@/lib/actions/daily-logbook";
import { SignaturePad } from "./signature-pad";
import type { LogbookResult } from "@/lib/weekly-logbook";

export function WeeklySignatureForm({ entryId, revision, email }: { entryId: string; revision: number; email: string }) {
  const [state, action, pending] = useActionState<LogbookResult, FormData>(reviewWeeklyLogbookAction, {});
  const [name, setName] = useState("");
  const [rating, setRating] = useState("");
  const [feedback, setFeedback] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  return <section className="weekly-signature-panel"><h3><PenLine size={22} />Work supervisor’s review</h3><p>Review the five daily records, rate overall behaviour, and sign this week.</p>
    <form action={action} onReset={(event) => event.preventDefault()}><input type="hidden" name="entryId" value={entryId} /><input type="hidden" name="revision" value={revision} />
      {state.error && <p className="form-message form-message--error" role="alert">{state.error}</p>}{state.success && <p className="form-message form-message--success" role="status">{state.success}</p>}
      <fieldset className="behaviour-rating-input"><legend>Overall behaviour this week</legend><p>Consider punctuality, teamwork, communication, and professionalism.</p><div>{[1,2,3,4,5].map((score) => <label key={score}><input type="radio" name="behaviourRating" value={score} checked={rating === String(score)} onChange={() => setRating(String(score))} /><span>{score}</span></label>)}</div><small>1 Needs improvement · 3 Meets expectations · 5 Excellent</small></fieldset>
      {state.fieldErrors?.behaviourRating && <p className="field-error" role="alert">{state.fieldErrors.behaviourRating[0]}</p>}
      <label className="field-label block" htmlFor="behaviourComment">Behaviour feedback <span className="muted">(optional)</span></label><textarea id="behaviourComment" name="behaviourComment" value={feedback} onChange={(event) => setFeedback(event.target.value)} rows={2} maxLength={1000} className="field-input" placeholder="What went well, and what could improve?" />
      <label className="field-label block" htmlFor="signatureName">Full name as your signature</label><input id="signatureName" name="signatureName" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={120} className="field-input" placeholder="Your full name" />{state.fieldErrors?.signatureName && <p className="field-error" role="alert">{state.fieldErrors.signatureName[0]}</p>}
      <p className="signature-account">Signing from {email}</p><SignaturePad />
      <label className="signature-consent"><input type="checkbox" name="consent" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I confirm I reviewed this week’s records and the behaviour rating is my assessment. My signature will lock this week.</span></label>{state.fieldErrors?.consent && <p className="field-error" role="alert">{state.fieldErrors.consent[0]}</p>}
      <label className="field-label block" htmlFor="supervisorComment">Weekly supervisor comment</label><textarea id="supervisorComment" name="supervisorComment" value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={1000} className="field-input" placeholder="Comment on the week’s work, progress, or changes needed. Required for signing and returning the week." />{state.fieldErrors?.supervisorComment && <p className="field-error" role="alert">{state.fieldErrors.supervisorComment[0]}</p>}
      <div className="weekly-review-actions"><button type="submit" name="decision" value="sign" disabled={pending} className="button button--primary">{pending ? "Saving review…" : "Sign this week"}<PenLine size={18} /></button><button type="submit" name="decision" value="return" disabled={pending} className="button button--outline">Return for changes<ArrowUpRight size={17} /></button></div>
    </form>
  </section>;
}
