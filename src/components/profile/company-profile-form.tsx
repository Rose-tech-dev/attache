"use client";

import { useActionState } from "react";
import { updateCompanyProfileAction, type ActionState } from "@/lib/actions/profile";
import { Field, TextInput, TextArea, Select, SubmitButton, FormError } from "@/components/form";
import { KENYAN_COUNTIES } from "@/lib/constants";

type Company = {
  name: string;
  industry: string;
  description: string;
  county: string;
  contactPersonName: string;
  contactEmail: string;
};

export function CompanyProfileForm({ company }: { company: Company }) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateCompanyProfileAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />
      {state?.success && (
        <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          {state.success}
        </p>
      )}

      <Field label="Company name" htmlFor="name" errors={state?.fieldErrors?.name}>
        <TextInput id="name" name="name" type="text" required defaultValue={company.name} />
      </Field>

      <Field label="Industry" htmlFor="industry" errors={state?.fieldErrors?.industry}>
        <TextInput id="industry" name="industry" type="text" required defaultValue={company.industry} />
      </Field>

      <Field label="Description" htmlFor="description" errors={state?.fieldErrors?.description}>
        <TextArea id="description" name="description" required rows={3} defaultValue={company.description} />
      </Field>

      <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
        <Select id="county" name="county" required defaultValue={company.county}>
          {KENYAN_COUNTIES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Contact person" htmlFor="contactPersonName" errors={state?.fieldErrors?.contactPersonName}>
        <TextInput
          id="contactPersonName"
          name="contactPersonName"
          type="text"
          required
          defaultValue={company.contactPersonName}
        />
      </Field>

      <Field label="Contact email" htmlFor="contactEmail" errors={state?.fieldErrors?.contactEmail}>
        <TextInput id="contactEmail" name="contactEmail" type="email" required defaultValue={company.contactEmail} />
      </Field>

      <SubmitButton>Save profile</SubmitButton>
    </form>
  );
}
