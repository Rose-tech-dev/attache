import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";

export default async function CompanyApplicantDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { companyId } = await requirePageCompanyStaff();
  const { studentId } = await params;

  // Ownership check: only show this student's profile if they have applied
  // to one of this company's postings.
  const application = await prisma.application.findFirst({
    where: { studentId, status: { in: ["APPLIED", "SHORTLISTED", "ACCEPTED"] }, posting: { companyId } },
    include: {
      student: { include: { course: true, institution: true } },
      posting: true,
    },
  });
  if (!application) notFound();

  const { student } = application;

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{student.fullName}</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {student.course.name} · Year {student.yearOfStudy} · {student.institution.name}
      </p>
      <p className="text-sm text-gray-600 dark:text-gray-400">{student.county}</p>

      {student.bio && <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">{student.bio}</p>}

      {student.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {student.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4">
        {student.cvFileUrl ? (
          <a
            href={`/api/files/${student.cvFileUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            View CV
          </a>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">No CV uploaded.</p>
        )}
      </div>

      <p className="mt-6 text-xs text-gray-500 dark:text-gray-400">
        Applied to {application.posting.title} on {application.appliedAt.toLocaleDateString()}
      </p>
    </main>
  );
}
