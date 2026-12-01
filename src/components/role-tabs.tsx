"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function RoleTabs({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="role-navigation" aria-label="Workspace navigation">
      <div className="site-container role-navigation__inner">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
