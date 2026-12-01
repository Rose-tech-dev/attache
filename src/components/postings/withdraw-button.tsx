"use client";

import { useActionState } from "react";
import { withdrawApplicationAction, type ActionState } from "@/lib/actions/application";
import { FormError } from "@/components/form";

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(withdrawApplicationAction, undefined);

  if (state?.success) {
    return <p className="text-xs text-gray-500 dark:text-gray-400">{state.success}</p>;
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="applicationId" value={applicationId} />
      <FormError message={state?.error} />
      <button type="submit" className="text-xs font-medium text-red-600 dark:text-red-400">
        Withdraw application
      </button>
    </form>
  );
}
