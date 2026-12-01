"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/actions/assessment";
import { Field, TextInput, TextArea, SubmitButton, FormError } from "@/components/form";
import { ASSESSMENT_CRITERIA } from "@/lib/constants";

type Action = (prevState: ActionState, formData: FormData) => Promise<ActionState>;

export function AssessmentForm({
  placementId,
  action,
  existing,
}: {
  placementId: string;
  action: Action;
  existing?: { rubricScores: Record<string, number>; comments: string | null; totalScore: number } | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormError message={state?.error} />
      {state?.success && <p className="text-xs text-green-700 dark:text-green-400">{state.success}</p>}
      <input type="hidden" name="placementId" value={placementId} />

      {ASSESSMENT_CRITERIA.map((criterion) => (
        <Field
          key={criterion.key}
          label={`${criterion.label} (0–10)`}
          htmlFor={criterion.key}
          errors={state?.fieldErrors?.rubricScores}
        >
          <TextInput
            id={criterion.key}
            name={criterion.key}
            type="number"
            min={0}
            max={10}
            required
            defaultValue={existing?.rubricScores[criterion.key] ?? ""}
          />
        </Field>
      ))}

      <Field label="Comments" htmlFor="comments" errors={state?.fieldErrors?.comments}>
        <TextArea id="comments" name="comments" rows={3} defaultValue={existing?.comments ?? ""} />
      </Field>

      <SubmitButton>{existing ? "Update assessment" : "Submit assessment"}</SubmitButton>
      {existing && (
        <p className="text-xs text-gray-500 dark:text-gray-400">Current total: {existing.totalScore}</p>
      )}
    </form>
  );
}
