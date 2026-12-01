"use client";

import { useActionState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { revokeAllSessionsAction } from "@/lib/actions/settings";
import type { PasswordChangeResult } from "@/lib/account-settings";

export function SessionSecurityForm() {
  const [state, action, pending] = useActionState<PasswordChangeResult, FormData>(revokeAllSessionsAction, {});
  return <section className="settings-panel password-panel">
    <div className="settings-panel__heading"><div><h2><ShieldCheck size={24} strokeWidth={1.5} />Your signed-in devices</h2><p>Sessions expire after 8 hours. Sign out all devices if you used a shared computer or notice unusual activity. This includes this device.</p></div></div>
    <form action={action}>
      {state.error && <p className="form-message form-message--error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="button button--outline"><LogOut size={18} aria-hidden="true" />{pending ? "Signing out devices…" : "Sign out all devices"}</button>
    </form>
  </section>;
}
