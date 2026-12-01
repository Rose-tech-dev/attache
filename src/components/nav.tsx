import Link from "next/link";
import { Settings } from "lucide-react";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { Logo } from "@/components/logo";
import { MobileNavigation } from "@/components/mobile-navigation";
import { DASHBOARD_BY_ROLE } from "@/lib/constants";

const publicLinks = [
  { href: "/#students", label: "For students" },
  { href: "/#institutions", label: "For institutions" },
  { href: "/#companies", label: "For companies" },
];

export async function Nav() {
  const session = await auth();
  const links = session?.user
    ? [{ href: DASHBOARD_BY_ROLE[session.user.role], label: "Dashboard" }]
    : publicLinks;

  return (
    <header className={"site-header " + (session?.user ? "site-header--workspace" : "")}>
      <div className="site-container site-header__inner">
        <Link href="/" aria-label="Attaché home"><Logo /></Link>
        <nav className="desktop-navigation" aria-label="Main navigation">
          {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
          {session?.user ? (
            <>
              <Link href="/settings" className="inline-flex items-center gap-2"><Settings className="h-4 w-4" /> Settings</Link>
              <SignOutButton className="text-base" />
            </>
          ) : (
            <><Link href="/login">Sign in</Link><Link href="/register" className="button button--outline">Get started</Link></>
          )}
        </nav>
        <MobileNavigation>
            {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
            {session?.user ? (
              <><Link href="/settings">Settings</Link><SignOutButton /></>
            ) : (
              <><Link href="/login">Sign in</Link><Link href="/register" className="button button--primary">Get started</Link></>
            )}
        </MobileNavigation>
      </div>
    </header>
  );
}
