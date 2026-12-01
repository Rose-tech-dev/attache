"use client";

import { useActionState } from "react";
import { updatePlacementSupervisorsAction, updatePlacementStatusAction, type ActionState } from "@/lib/actions/placement";
import { Field, Select, SubmitButton, FormError } from "@/components/form";

type StaffOption = { id: string; email: string };

export function SupervisorForm({
  placementId,
  academicSupervisorId,
  industrySupervisorId,
  academicStaff,
  industryStaff,
  status,
}: {
  placementId: string;
  academicSupervisorId: string | null;
  industrySupervisorId: string | null;
  academicStaff: StaffOption[];
  industryStaff: StaffOption[];
  status: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(updatePlacementSupervisorsAction, undefined);
  const [statusState, statusFormAction] = useActionState<ActionState, FormData>(updatePlacementStatusAction, undefined);

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} className="flex flex-col gap-3">
        <FormError message={state?.error} />
        {state?.success && <p className="text-xs text-green-700 dark:text-green-400">{state.success}</p>}
        <input type="hidden" name="placementId" value={placementId} />

        <Field label="Academic supervisor" htmlFor="academicSupervisorId" errors={state?.fieldErrors?.academicSupervisorId}>
          <Select id="academicSupervisorId" name="academicSupervisorId" defaultValue={academicSupervisorId ?? ""}>
            <option value="">Unassigned</option>
            {academicStaff.map((staff) => (
              <option key={staff.id} value={staff.id}>
                {staff.email}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Industry supervisor" htmlFor="industrySupervisorId" errors={state?.fieldErrors?.industrySupervisorId}>
          <Select id="industrySupervisorId" name="industrySupervisorId" defaultValue={industrySupervisorId ?? ""}>
            <option value="">Unassigned</option>
            {industryStaff.map((staff) => (
              <option key={staff.id} value={staff.id}>
                {staff.email}
              </option>
            ))}
          </Select>
        </Field>

        <SubmitButton>Save supervisors</SubmitButton>
      </form>

      {status === "ACTIVE" && (
        <form action={statusFormAction} className="flex flex-col gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
          <FormError message={statusState?.error} />
          <input type="hidden" name="placementId" value={placementId} />
          <div className="flex gap-2">
            <button
              type="submit"
              name="status"
              value="COMPLETED"
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              Mark completed
            </button>
            <button
              type="submit"
              name="status"
              value="TERMINATED"
              className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
            >
              Terminate
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
