"use client";

import { useActionState } from "react";
import { confirmPlacementAction, type ActionState } from "@/lib/actions/placement";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/form";

type StaffOption = { id: string; email: string };

export function ConfirmPlacementForm({
  applicationId,
  academicStaff,
  industryStaff,
}: {
  applicationId: string;
  academicStaff: StaffOption[];
  industryStaff: StaffOption[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(confirmPlacementAction, undefined);

  if (state?.success) {
    return (
      <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
        {state.success}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950">
      <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">Confirm placement</p>
      <FormError message={state?.error} />
      <input type="hidden" name="applicationId" value={applicationId} />

      <Field label="Start date" htmlFor="startDate" errors={state?.fieldErrors?.startDate}>
        <TextInput id="startDate" name="startDate" type="date" required />
      </Field>

      <Field label="Academic supervisor" htmlFor="academicSupervisorId" errors={state?.fieldErrors?.academicSupervisorId}>
        <Select id="academicSupervisorId" name="academicSupervisorId" defaultValue="">
          <option value="">Unassigned</option>
          {academicStaff.map((staff) => (
            <option key={staff.id} value={staff.id}>
              {staff.email}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Industry supervisor" htmlFor="industrySupervisorId" errors={state?.fieldErrors?.industrySupervisorId}>
        <Select id="industrySupervisorId" name="industrySupervisorId" defaultValue="">
          <option value="">Unassigned</option>
          {industryStaff.map((staff) => (
            <option key={staff.id} value={staff.id}>
              {staff.email}
            </option>
          ))}
        </Select>
      </Field>

      <SubmitButton pendingText="Confirming…">Confirm placement</SubmitButton>
    </form>
  );
}
