"use client";

import { useActionState } from "react";
import { applyToPostingAction, type ActionState } from "@/lib/actions/application";
import { SubmitButton, FormError } from "@/components/form";

export function ApplyButton({ postingId }: { postingId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(applyToPostingAction, undefined);

  if (state?.success) {
    return (
      <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
        {state.success}
      </p>
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="postingId" value={postingId} />
      <FormError message={state?.error} />
      <SubmitButton pendingText="Applying…">Apply now</SubmitButton>
    </form>
  );
}
