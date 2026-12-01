"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, BookOpen, User, Users, Handshake, Briefcase, Files } from "lucide-react";

// Icon components (functions) can't be passed as props from a Server
// Component layout into this Client Component — they aren't serializable
// across the RSC boundary. So each role's nav is defined here, keyed by a
// plain string the layout passes in instead.
const NAV_BY_ROLE = {
  student: [
    { href: "/student/dashboard", label: "Home", icon: Home },
    { href: "/student/postings", label: "Search", icon: Search },
    { href: "/student/logbook", label: "Logbook", icon: BookOpen },
    { href: "/student/profile", label: "Profile", icon: User },
  ],
  institution: [
    { href: "/institution/dashboard", label: "Home", icon: Home },
    { href: "/institution/students", label: "Students", icon: Users },
    { href: "/institution/partnerships", label: "Partners", icon: Handshake },
    { href: "/institution/profile", label: "Profile", icon: User },
  ],
  company: [
    { href: "/company/dashboard", label: "Home", icon: Home },
    { href: "/company/postings", label: "Postings", icon: Briefcase },
    { href: "/company/interns", label: "Trainees", icon: Users },
    { href: "/company/profile", label: "Profile", icon: User },
  ],
} as const;

export function BottomNav({ role, logbookAvailable = true }: { role: keyof typeof NAV_BY_ROLE; logbookAvailable?: boolean }) {
  const pathname = usePathname();
  const items = NAV_BY_ROLE[role].map((item) => role === "student" && !logbookAvailable && item.href === "/student/logbook" ? { href: "/student/applications", label: "Applications", icon: Files } : item);
  return (
    <nav className="bottom-navigation" aria-label="Mobile workspace navigation">
      <div className="bottom-navigation__inner">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href} className="bottom-navigation__item" aria-current={active ? "page" : undefined}>
              <item.icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.6} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
