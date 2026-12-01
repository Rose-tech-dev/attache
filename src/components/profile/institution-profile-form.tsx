"use client";

import { useActionState } from "react";
import { updateInstitutionProfileAction, type ActionState } from "@/lib/actions/profile";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/form";
import { KENYAN_COUNTIES } from "@/lib/constants";

type Institution = {
  name: string;
  type: string;
  county: string;
  contactPersonName: string;
  contactEmail: string;
  emailDomains: string[];
  verified: boolean;
};

export function InstitutionProfileForm({ institution }: { institution: Institution }) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateInstitutionProfileAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />
      {state?.success && (
        <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          {state.success}
        </p>
      )}

      <div
        className={`rounded-md px-3 py-2 text-sm ${
          institution.verified
            ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
            : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
        }`}
      >
        {institution.verified
          ? "Verified institution"
          : "Not yet verified — students will see an unverified notice until an admin verifies this account."}
      </div>

      <Field label="Institution name" htmlFor="name" errors={state?.fieldErrors?.name}>
        <TextInput id="name" name="name" type="text" required defaultValue={institution.name} />
      </Field>

      <Field label="Type" htmlFor="type" errors={state?.fieldErrors?.type}>
        <Select id="type" name="type" required defaultValue={institution.type}>
          <option value="UNIVERSITY">University</option>
          <option value="TVET">TVET college</option>
          <option value="COLLEGE">College</option>
        </Select>
      </Field>

      <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
        <Select id="county" name="county" required defaultValue={institution.county}>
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
          defaultValue={institution.contactPersonName}
        />
      </Field>

      <Field label="Contact email" htmlFor="contactEmail" errors={state?.fieldErrors?.contactEmail}>
        <TextInput
          id="contactEmail"
          name="contactEmail"
          type="email"
          required
          defaultValue={institution.contactEmail}
        />
      </Field>

      <Field
        label="Student email domains"
        htmlFor="emailDomainsRaw"
        errors={state?.fieldErrors?.emailDomainsRaw}
        hint="Comma-separated. Students with these email domains are auto-recognized at sign up."
      >
        <TextInput
          id="emailDomainsRaw"
          name="emailDomainsRaw"
          type="text"
          defaultValue={institution.emailDomains.join(", ")}
        />
      </Field>

      <SubmitButton>Save profile</SubmitButton>
    </form>
  );
}
