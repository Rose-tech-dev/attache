import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { StudentProfileForm } from "@/components/profile/student-profile-form";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { PageHeader } from "@/components/workspace/workspace-ui";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/constants";

export default async function StudentProfilePage() {
  const { profile } = await requirePageStudentProfile();

  const courses = await prisma.course.findMany({
    where: { OR: [{ institutionId: null }, { institutionId: profile.institutionId }] },
    select: { id: true, name: true, level: true, institutionId: true },
    orderBy: { name: "asc" },
  });

  return (
    <main className="workspace-page profile-page">
      <PageHeader title="Introduce yourself." description="The skills, interests, and experience behind your next step." />
      <div className="profile-layout"><div className="profile-form-panel">
        <StudentProfileForm profile={profile} courses={courses} maxUploadSizeMb={Math.round(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024))} />
      </div><aside className="profile-note"><Avatar name={profile.fullName} size={64} /><h2>{profile.fullName}</h2><p>Year {profile.yearOfStudy} · {profile.county}</p><div className="profile-note__rule" /><h3>Let your experience speak.</h3><p>Keep your skills and CV up to date so companies can get to know you.</p><Link href="/settings?tab=account" className="text-link">Account settings ↗</Link></aside></div>
    </main>
  );
}
