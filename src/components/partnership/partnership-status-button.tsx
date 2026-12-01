"use client";

import { useTransition } from "react";
import { updatePartnershipStatusAction } from "@/lib/actions/partnership";

export function PartnershipStatusButton({
  partnershipId,
  status,
  label,
  variant = "default",
}: {
  partnershipId: string;
  status: "ACTIVE" | "ENDED";
  label: string;
  variant?: "default" | "danger";
}) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    const formData = new FormData();
    formData.set("partnershipId", partnershipId);
    formData.set("status", status);
    startTransition(async () => {
      await updatePartnershipStatusAction(undefined, formData);
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleClick}
      className={`rounded-md border px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${
        variant === "danger"
          ? "border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          : "border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
      }`}
    >
      {isPending ? "Saving…" : label}
    </button>
  );
}
