"use client";

import { useActionState, useState } from "react";
import { reviewLogbookEntryAction, type ActionState } from "@/lib/actions/logbook";
import { FormError } from "@/components/form";

export function LogbookReviewControls({ entryId }: { entryId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(reviewLogbookEntryAction, undefined);
  const [comment, setComment] = useState("");

  if (state?.success) {
    return <p className="mt-2 text-xs text-green-700 dark:text-green-400">{state.success}</p>;
  }

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2 border-t border-gray-200 pt-3 dark:border-gray-800">
      <FormError message={state?.error} />
      <input type="hidden" name="entryId" value={entryId} />
      <textarea
        name="supervisorComment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment"
        rows={2}
        className="rounded-md border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          name="approvalStatus"
          value="APPROVED"
          className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
        >
          Approve
        </button>
        <button
          type="submit"
          name="approvalStatus"
          value="REJECTED"
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          Reject
        </button>
      </div>
    </form>
  );
}
