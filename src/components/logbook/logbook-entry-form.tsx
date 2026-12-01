"use client";

import { useActionState } from "react";
import { createLogbookEntryAction, type ActionState } from "@/lib/actions/logbook";
import { Field, TextInput, TextArea, SubmitButton, FormError } from "@/components/form";

export function LogbookEntryForm({ placementId, nextWeekNumber }: { placementId: string; nextWeekNumber: number }) {
  const [state, formAction] = useActionState<ActionState, FormData>(createLogbookEntryAction, undefined);
  return <form action={formAction} className="logbook-composer">
    <h2>This week, in your words.</h2><FormError message={state?.error} />{state?.success && <p className="form-message form-message--success" role="status">{state.success}</p>}
    <input type="hidden" name="placementId" value={placementId} />
    <div className="form-grid"><Field label="Week number" htmlFor="weekNumber" errors={state?.fieldErrors?.weekNumber}><TextInput id="weekNumber" name="weekNumber" type="number" min={1} required defaultValue={nextWeekNumber} /></Field><Field label="Hours worked" htmlFor="hours" errors={state?.fieldErrors?.hours}><TextInput id="hours" name="hours" type="number" min={0} max={168} required defaultValue={40} /></Field></div>
    <div className="form-grid"><Field label="From" htmlFor="dateFrom" errors={state?.fieldErrors?.dateFrom}><TextInput id="dateFrom" name="dateFrom" type="date" required /></Field><Field label="To" htmlFor="dateTo" errors={state?.fieldErrors?.dateTo}><TextInput id="dateTo" name="dateTo" type="date" required /></Field></div>
    <Field label="What did you work on?" htmlFor="activities" errors={state?.fieldErrors?.activities}><TextArea id="activities" name="activities" required rows={6} placeholder="The tasks, the things you learned, and what challenged you…" /></Field><SubmitButton pendingText="Submitting…">Submit entry ↗</SubmitButton>
  </form>;
}
