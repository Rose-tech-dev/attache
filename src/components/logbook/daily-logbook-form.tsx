"use client";

import { useActionState, useState } from "react";
import { ArrowUpRight, Save, ChevronDown } from "lucide-react";
import { saveDailyLogbookAction } from "@/lib/actions/daily-logbook";
import type { DailyRecord, LogbookResult } from "@/lib/weekly-logbook";

type Day = { day: DailyRecord["day"]; label: string; date: string; activities: string; learning: string; hours: number };
export function DailyLogbookForm({ placementId, weekNumber, revision, days }: { placementId: string; weekNumber: number; revision: number; days: Day[] }) {
  const [state, action, pending] = useActionState<LogbookResult, FormData>(saveDailyLogbookAction, {});
  const [drafts, setDrafts] = useState(days);
  function edit(index: number, field: "activities" | "learning" | "hours", value: string) {
    setDrafts((current) => current.map((day, position) => position === index ? { ...day, [field]: field === "hours" ? Number(value) : value } : day));
  }
  return <form action={action} className="daily-logbook-form">
    <input type="hidden" name="placementId" value={placementId} /><input type="hidden" name="weekNumber" value={weekNumber} /><input type="hidden" name="revision" value={revision} />
    {state.error && <p className="form-message form-message--error" role="alert">{state.error}</p>}
    {state.success && <p className="form-message form-message--success" role="status">{state.success}</p>}
    <p className="daily-logbook-help">Save as you go. Submit once Monday to Friday are complete. For an absence or holiday, enter 0 hours and explain it in the day’s record.</p>
    <div className="daily-day-list">{drafts.map((day, index) => {
      const error = (field: string) => state.fieldErrors?.[day.day + "." + field]?.[0];
      const hasError = Object.keys(state.fieldErrors ?? {}).some((field) => field.startsWith(day.day + "."));
      return <details key={weekNumber + "-" + day.day} className="daily-day" open={index === 0 || hasError}>
        <summary><span className="daily-day__number">0{index + 1}</span><span><strong>{day.label}</strong><small>{new Date(day.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" })}</small></span><ChevronDown size={19} aria-hidden="true" /></summary>
        <div className="daily-day__fields"><div className="daily-day__hours"><label className="field-label" htmlFor={day.day + "-hours"}>Hours worked</label><input id={day.day + "-hours"} name={day.day + ".hours"} type="number" min={0} max={24} step={1} value={day.hours} onChange={(event) => edit(index, "hours", event.target.value)} className="field-input" />{error("hours") && <p className="field-error" role="alert">{error("hours")}</p>}</div>
        <label className="field-label" htmlFor={day.day + "-activities"}>Work and activities</label><textarea id={day.day + "-activities"} name={day.day + ".activities"} value={day.activities} onChange={(event) => edit(index, "activities", event.target.value)} rows={3} maxLength={2000} className="field-input" placeholder="What did you do today?" aria-invalid={!!error("activities")} />{error("activities") && <p className="field-error" role="alert">{error("activities")}</p>}
        <label className="field-label" htmlFor={day.day + "-learning"}>What did you learn? <span className="muted">(optional)</span></label><textarea id={day.day + "-learning"} name={day.day + ".learning"} value={day.learning} onChange={(event) => edit(index, "learning", event.target.value)} rows={2} maxLength={1000} className="field-input" placeholder="A skill, an observation, or a challenge…" />
        </div>
      </details>;
    })}</div>
    <div className="daily-form-actions"><button type="submit" name="mode" value="draft" disabled={pending} className="button button--outline"><Save size={18} />{pending ? "Saving…" : "Save draft"}</button><button type="submit" name="mode" value="submit" disabled={pending} className="button button--primary">Submit week<ArrowUpRight size={19} /></button></div>
    <p className="settings-help">Your employer and school can see saved records. Submitting asks your work supervisor to sign the week.</p>
  </form>;
}
