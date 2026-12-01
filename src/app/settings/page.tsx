import Link from "next/link";
import { Download } from "lucide-react";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { AppearanceSettings } from "@/components/settings/appearance-settings";
import { PasswordChangeForm } from "@/components/settings/password-change-form";
import { SessionSecurityForm } from "@/components/settings/session-security-form";
import { Avatar } from "@/components/avatar";
import { SignOutButton } from "@/components/sign-out-button";
import { getWorkspaceIdentity } from "@/lib/workspace-identity";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [identity, params] = await Promise.all([getWorkspaceIdentity(), searchParams]);
  const account = params.tab === "account";
  return <WorkspaceShell><main className="workspace-page settings-page">
    <PageHeader title="Settings" description="Make Attaché work for you." />
    <nav className="settings-tabs" aria-label="Settings sections"><Link href="/settings" aria-current={!account ? "page" : undefined}>Appearance</Link><Link href="/settings?tab=account" aria-current={account ? "page" : undefined}>Account &amp; security</Link></nav>
    {account ? <div className="account-settings">
      <section className="account-summary"><Avatar name={identity.name} size={56} /><div><h2>{identity.name}</h2><p>{identity.email}</p><small>{identity.role[0].toUpperCase() + identity.role.slice(1)} · {identity.organization}</small></div><Link className="text-link" href={"/" + identity.role + "/profile"}>Edit profile</Link></section>
      <PasswordChangeForm />
      <SessionSecurityForm />
      <section className="settings-panel data-panel"><Download size={28} strokeWidth={1.5} /><div><h2>Your data</h2><p>Take a copy of your account and profile information.</p></div><a href="/api/account/export" download className="button button--outline">Download my data<Download size={17} /></a></section>
      <SignOutButton className="settings-signout" />
    </div> : <AppearanceSettings role={identity.role} logbookAvailable={identity.logbookAvailable} />}
  </main></WorkspaceShell>;
}
