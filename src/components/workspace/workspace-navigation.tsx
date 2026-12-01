"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Search, Files, BriefcaseBusiness, BookOpenText, UserRound, UsersRound, Handshake, Settings2 } from "lucide-react";
import { getWorkspaceLinks, type WorkspaceRole } from "@/lib/workspace-links";

const icons = { dashboard: LayoutDashboard, search: Search, applications: Files, placement: BriefcaseBusiness, logbook: BookOpenText, profile: UserRound, people: UsersRound, partners: Handshake };
export function WorkspaceNavigation({ role, settingsOnly = false, logbookAvailable = true }: { role: WorkspaceRole; settingsOnly?: boolean; logbookAvailable?: boolean }) {
  const pathname = usePathname();
  const items = settingsOnly ? [{ href: "/settings", label: "Settings", icon: "settings" as const }] : getWorkspaceLinks(role, logbookAvailable);
  return <nav className="workspace-nav" aria-label={settingsOnly ? "Account navigation" : "Workspace navigation"}>
    {items.map((item) => {
      const Icon = item.icon === "settings" ? Settings2 : icons[item.icon];
      const active = pathname === item.href || pathname.startsWith(item.href + "/");
      return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}><Icon size={20} strokeWidth={1.5} aria-hidden="true" /><span>{item.label}</span></Link>;
    })}
  </nav>;
}
