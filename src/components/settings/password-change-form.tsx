"use client";

import { useActionState } from "react";
import { KeyRound, ArrowUpRight } from "lucide-react";
import { PasswordInput } from "@/components/password-input";
import { changePasswordAction } from "@/lib/actions/settings";
import type { PasswordChangeResult } from "@/lib/account-settings";

export function PasswordChangeForm() {
  const [state, action, pending] = useActionState<PasswordChangeResult, FormData>(changePasswordAction, {});
  const fields = [{ name: "currentPassword", label: "Current password", autoComplete: "current-password" }, { name: "newPassword", label: "New password", autoComplete: "new-password" }, { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" }] as const;
  return <section className="settings-panel password-panel">
    <div className="settings-panel__heading"><div><h2><KeyRound size={24} strokeWidth={1.5} />Change your password</h2><p>Changing your password signs you out on every device. Sign in again with your new password.</p></div></div>
    <form action={action} className="password-change-form">
      {state.error && <p className="form-message form-message--error" role="alert">{state.error}</p>}
      {state.success && <p className="form-message form-message--success" role="status">Password changed. Sign in again with your new password.</p>}
      <div className="password-fields">{fields.map((field) => <div key={field.name} className={field.name === "currentPassword" ? "password-current" : undefined}>
        <label className="field-label block" htmlFor={field.name}>{field.label}</label>
        <PasswordInput id={field.name} name={field.name} autoComplete={field.autoComplete} required maxLength={field.name === "currentPassword" ? 1024 : 72} visibilityLabel={field.label.toLowerCase()} aria-invalid={!!state.fieldErrors?.[field.name]} aria-describedby={state.fieldErrors?.[field.name] ? field.name + "-error" : field.name === "newPassword" ? "password-rules" : undefined} />
        {state.fieldErrors?.[field.name] && <p id={field.name + "-error"} className="field-error" role="alert">{state.fieldErrors[field.name]?.[0]}</p>}
      </div>)}</div>
      <p id="password-rules" className="settings-help">At least 8 characters, including a letter and a number.</p>
      <button type="submit" disabled={pending} className="button button--brand">{pending ? "Updating password…" : "Update password"}<ArrowUpRight size={19} aria-hidden="true" /></button>
    </form>
  </section>;
}
