"use client";

import { useActionState } from "react";
import { proposePartnershipAction, type ActionState } from "@/lib/actions/partnership";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/form";

type Company = { id: string; name: string };

export function ProposePartnershipForm({ companies }: { companies: Company[] }) {
  const [state, formAction] = useActionState<ActionState, FormData>(proposePartnershipAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Propose a partnership</p>
      <FormError message={state?.error} />
      {state?.success && <p className="text-xs text-green-700 dark:text-green-400">{state.success}</p>}

      <Field label="Company" htmlFor="companyId" errors={state?.fieldErrors?.companyId}>
        <Select id="companyId" name="companyId" required defaultValue="">
          <option value="" disabled>
            Select a company
          </option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Start date" htmlFor="startDate" errors={state?.fieldErrors?.startDate}>
        <TextInput id="startDate" name="startDate" type="date" required />
      </Field>

      <Field label="Slots offered" htmlFor="slotsOffered" errors={state?.fieldErrors?.slotsOffered}>
        <TextInput id="slotsOffered" name="slotsOffered" type="number" min={1} required defaultValue={5} />
      </Field>

      <Field label="Contact person" htmlFor="contactPerson" errors={state?.fieldErrors?.contactPerson}>
        <TextInput id="contactPerson" name="contactPerson" type="text" required />
      </Field>

      <SubmitButton pendingText="Proposing…">Propose partnership</SubmitButton>
    </form>
  );
}
