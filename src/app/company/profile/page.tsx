import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { CompanyProfileForm } from "@/components/profile/company-profile-form";
import Link from "next/link";
import { PageHeader } from "@/components/workspace/workspace-ui";

export default async function CompanyProfilePage() {
  const { companyId } = await requirePageCompanyStaff();
  const company = await prisma.company.findUniqueOrThrow({
    where: { id: companyId },
    select: {
      name: true,
      industry: true,
      description: true,
      county: true,
      contactPersonName: true,
      contactEmail: true,
    },
  });

  return (
    <main className="workspace-page profile-page">
      <PageHeader title="A place for new talent." description="Help students get to know the people and work behind your company." />
      <div className="profile-layout"><div className="profile-form-panel">
        <CompanyProfileForm company={company} />
      </div><aside className="profile-note"><span className="organization-mark">{company.name[0]}</span><h2>{company.name}</h2><p>{company.industry} · {company.county}</p><div className="profile-note__rule" /><h3>Make the introduction count.</h3><p>A clear description and current contact details help students find their fit.</p><Link href="/settings?tab=account" className="text-link">Account settings ↗</Link></aside></div>
    </main>
  );
}
