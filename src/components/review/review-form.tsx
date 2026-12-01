"use client";

import { useActionState, useState } from "react";
import { submitReviewAction, type ActionState } from "@/lib/actions/review";
import { TextArea, SubmitButton, FormError } from "@/components/form";

export function ReviewForm({ companyId, existingRating }: { companyId: string; existingRating?: number }) {
  const [state, formAction] = useActionState<ActionState, FormData>(submitReviewAction, undefined);
  const [rating, setRating] = useState(existingRating ?? 5);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
        {existingRating ? "Update your review" : "Leave a review"}
      </p>
      <FormError message={state?.error} />
      {state?.success && <p className="text-xs text-green-700 dark:text-green-400">{state.success}</p>}
      <input type="hidden" name="companyId" value={companyId} />

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            className={`text-2xl ${value <= rating ? "text-amber-500" : "text-gray-300 dark:text-gray-700"}`}
          >
            ★
          </button>
        ))}
        <input type="hidden" name="rating" value={rating} />
      </div>

      <TextArea name="comment" rows={3} placeholder="Optional comment" />

      <SubmitButton pendingText="Submitting…">Submit review</SubmitButton>
    </form>
  );
}
