"use client";

import { useTransition } from "react";
import { setPostingStatusAction } from "@/lib/actions/posting";

export function PostingStatusToggle({ postingId, status }: { postingId: string; status: "OPEN" | "CLOSED" }) {
  const [isPending, startTransition] = useTransition();
  const nextStatus = status === "OPEN" ? "CLOSED" : "OPEN";

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await setPostingStatusAction(postingId, nextStatus);
        })
      }
      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
    >
      {isPending ? "Updating…" : status === "OPEN" ? "Close posting" : "Reopen posting"}
    </button>
  );
}
