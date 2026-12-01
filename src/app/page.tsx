import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { RoleChoiceCard } from "@/components/role-choice-card";
import { auth } from "@/lib/auth";
import { getWorkspaceIdentity } from "@/lib/workspace-identity";
import { cookies } from "next/headers";
import { PREFERENCES_COOKIE, parsePreferences, getStartPage } from "@/lib/preferences";

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    const preferences = parsePreferences((await cookies()).get(PREFERENCES_COOKIE)?.value);
    const identity = await getWorkspaceIdentity();
    redirect(getStartPage(session.user.role, preferences.startPage, identity.logbookAvailable));
  }

  return (
    <main className="landing-page">
      <section className="site-container landing-hero" aria-labelledby="hero-heading">
        <div>
          <h1 id="hero-heading"><span>Attachments and </span><span>internships, </span><span>done right.</span></h1>
          <p className="landing-hero__description">
            Attaché connects students, institutions, and companies around one shared placement — the
            posting, the logbook, and the assessment, all in one loop.
          </p>
          <div className="landing-hero__actions">
            <Link href="/register" className="button button--primary">Get started <ArrowUpRight size={23} aria-hidden="true" /></Link>
            <Link href="/login" className="text-link">Sign in</Link>
          </div>
        </div>
        <div className="hero-art">
          <Image src="/attachment-journey.png" alt="An open logbook, graduation cap, and a paper plane taking flight"
            width={1360} height={1136} priority sizes="(max-width: 767px) 90vw, 46vw" className="journey-illustration" />
        </div>
      </section>
      <section className="site-container role-section" aria-labelledby="roles-heading">
        <div className="section-heading">
          <h2 id="roles-heading"><span className="highlight">Built around you</span></h2>
          <p>Students, institutions, and companies. One shared journey from application to assessment.</p>
        </div>
        <div className="role-grid">
          <RoleChoiceCard role="student" /><RoleChoiceCard role="institution" /><RoleChoiceCard role="company" />
        </div>
      </section>
      <footer className="site-container landing-footer">
        <div className="landing-footer__top">
          <Link href="/" aria-label="Attaché home"><Logo size={38} /></Link>
          <p>A shared journey. A stronger start.</p>
        </div>
        <div className="landing-footer__bottom">
          <p>© {new Date().getFullYear()} Attaché</p>
          <nav className="landing-footer__links" aria-label="Footer navigation">
            <Link href="/register/student">For students</Link>
            <Link href="/register/institution">For institutions</Link>
            <Link href="/register/company">For companies</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
