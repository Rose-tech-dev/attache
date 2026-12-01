"use client";

import { useActionState } from "react";
import { registerCompanyAction, type ActionState } from "@/lib/actions/auth";
import { Field, TextInput, TextArea, Select, SubmitButton, FormError } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { KENYAN_COUNTIES } from "@/lib/constants";

export function CompanyRegisterForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(registerCompanyAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />

      <Field label="Company name" htmlFor="name" errors={state?.fieldErrors?.name}>
        <TextInput id="name" name="name" type="text" required />
      </Field>

      <Field label="Industry" htmlFor="industry" errors={state?.fieldErrors?.industry}>
        <TextInput id="industry" name="industry" type="text" placeholder="e.g. Software Development" required />
      </Field>

      <Field label="Description" htmlFor="description" errors={state?.fieldErrors?.description}>
        <TextArea id="description" name="description" required rows={3} />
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

      <Field
        label="Work email"
        htmlFor="email"
        errors={state?.fieldErrors?.email}
        hint="Use the email address you want to sign in with."
      >
        <TextInput
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
      </Field>

      <Field label="Password" htmlFor="password" errors={state?.fieldErrors?.password} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" required autoComplete="new-password" />
      </Field>

      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}
