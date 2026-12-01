import Link from "next/link";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/avatar";
import { BottomNav } from "@/components/bottom-nav";
import { MobileNavigation } from "@/components/mobile-navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { WorkspaceNavigation } from "./workspace-navigation";
import { WORKSPACE_LINKS } from "@/lib/workspace-links";
import { getWorkspaceIdentity } from "@/lib/workspace-identity";

export async function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const identity = await getWorkspaceIdentity();
  const roleLabel = { student: "Student", company: "Company", institution: "Institution" }[identity.role];
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date());
  return <div className="app-shell">
    <aside className="workspace-sidebar">
      <div className="workspace-sidebar__top">
        <Link href={WORKSPACE_LINKS[identity.role][0].href} aria-label="Attaché dashboard"><Logo size={40} /></Link>
        <p className="workspace-role">{roleLabel}</p>
        <WorkspaceNavigation role={identity.role} logbookAvailable={identity.logbookAvailable} />
      </div>
      <div className="workspace-sidebar__bottom">
        <WorkspaceNavigation role={identity.role} logbookAvailable={identity.logbookAvailable} settingsOnly />
        <Link href={WORKSPACE_LINKS[identity.role].find((item) => item.key === "profile")!.href} className="workspace-person">
          <Avatar name={identity.name} size={42} />
          <span><strong>{identity.name}</strong><small title={identity.organization}>{identity.organization}</small></span>
        </Link>
        <SignOutButton className="workspace-signout" withIcon />
      </div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-toolbar">
        <Link className="workspace-mobile-brand" href={WORKSPACE_LINKS[identity.role][0].href}><Logo size={32} /></Link>
        <span className="workspace-toolbar__label">Your workspace</span>
        <time dateTime={new Date().toISOString().slice(0, 10)}>{date}</time>
        <MobileNavigation>
          <WorkspaceNavigation role={identity.role} logbookAvailable={identity.logbookAvailable} />
          <WorkspaceNavigation role={identity.role} logbookAvailable={identity.logbookAvailable} settingsOnly />
          <SignOutButton className="workspace-signout" withIcon />
        </MobileNavigation>
      </header>
      <div className="workspace-content">{children}</div>
    </div>
    <BottomNav role={identity.role} logbookAvailable={identity.logbookAvailable} />
  </div>;
}
