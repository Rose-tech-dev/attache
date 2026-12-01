import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { InstitutionProfileForm } from "@/components/profile/institution-profile-form";
import Link from "next/link";
import { PageHeader } from "@/components/workspace/workspace-ui";

export default async function InstitutionProfilePage() {
  const { institutionId } = await requirePageInstitutionStaff();
  const institution = await prisma.institution.findUniqueOrThrow({ where: { id: institutionId } });

  return (
    <main className="workspace-page profile-page">
      <PageHeader title="Keep your institution connected." description="Your details help students and companies stay in touch." />
      <div className="profile-layout"><div className="profile-form-panel">
        <InstitutionProfileForm institution={institution} />
      </div><aside className="profile-note"><span className="organization-mark">{institution.name[0]}</span><h2>{institution.name}</h2><p>{institution.county}</p><div className="profile-note__rule" /><h3>Support the next step.</h3><p>Keep your contact details and student email domains current.</p><Link href="/settings?tab=account" className="text-link">Account settings ↗</Link></aside></div>
    </main>
  );
}
