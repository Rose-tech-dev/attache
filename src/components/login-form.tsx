"use client";

import { useActionState } from "react";
import { loginAction, type ActionState } from "@/lib/actions/auth";
import { Field, TextInput, SubmitButton, FormError } from "@/components/form";
import { PasswordInput } from "@/components/password-input";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />

      <Field label="Email" htmlFor="email" errors={state?.fieldErrors?.email}>
        <TextInput id="email" name="email" type="email" required autoComplete="email" autoFocus />
      </Field>

      <Field label="Password" htmlFor="password" errors={state?.fieldErrors?.password}>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </Field>

      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
