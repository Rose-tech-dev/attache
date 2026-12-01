"use client";

import { useActionState } from "react";
import { registerInstitutionAction, type ActionState } from "@/lib/actions/auth";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { KENYAN_COUNTIES } from "@/lib/constants";

export function InstitutionRegisterForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(registerInstitutionAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />

      <Field label="Institution name" htmlFor="name" errors={state?.fieldErrors?.name}>
        <TextInput id="name" name="name" type="text" required />
      </Field>

      <Field label="Institution type" htmlFor="type" errors={state?.fieldErrors?.type}>
        <Select id="type" name="type" required defaultValue="">
          <option value="" disabled>
            Select type
          </option>
          <option value="UNIVERSITY">University</option>
          <option value="TVET">TVET college</option>
          <option value="COLLEGE">College</option>
        </Select>
      </Field>

      <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
        <Select id="county" name="county" required defaultValue="">
          <option value="" disabled>
            Select county
          </option>
          {KENYAN_COUNTIES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Contact person" htmlFor="contactPersonName" errors={state?.fieldErrors?.contactPersonName}>
        <TextInput id="contactPersonName" name="contactPersonName" type="text" required />
      </Field>

      <Field label="Work email" htmlFor="email" errors={state?.fieldErrors?.email} hint="Used to sign in and to auto-recognize your students.">
        <TextInput id="email" name="email" type="email" required autoComplete="email" />
      </Field>

      <Field label="Password" htmlFor="password" errors={state?.fieldErrors?.password} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" required autoComplete="new-password" />
      </Field>

      <Field
        label="Student email domains (optional)"
        htmlFor="emailDomainsRaw"
        errors={state?.fieldErrors?.emailDomainsRaw}
        hint="Comma-separated, e.g. students.example.ac.ke, example.ac.ke — lets students with these domains be auto-recognized."
      >
        <TextInput id="emailDomainsRaw" name="emailDomainsRaw" type="text" placeholder="students.example.ac.ke, example.ac.ke" />
      </Field>

      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}
