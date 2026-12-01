import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { PostingStatusToggle } from "@/components/postings/posting-status-toggle";
import { ApplicantRow } from "@/components/postings/applicant-row";
import { Badge, postingStatusColor } from "@/components/badge";

export default async function CompanyPostingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { companyId } = await requirePageCompanyStaff();
  const { id } = await params;

  const posting = await prisma.posting.findFirst({
    where: { id, companyId },
    include: {
      applications: {
        include: { student: { include: { course: true } } },
        orderBy: { appliedAt: "desc" },
      },
    },
  });
  if (!posting) notFound();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{posting.title}</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {posting.type} · {posting.county} · {posting.durationWeeks} weeks
          </p>
        </div>
        <Badge color={postingStatusColor(posting.status)}>{posting.status}</Badge>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{posting.description}</p>

      <div className="mt-4 flex gap-2">
        <Link
          href={`/company/postings/${posting.id}/edit`}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
        >
          Edit
        </Link>
        <PostingStatusToggle postingId={posting.id} status={posting.status} />
      </div>

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Applicants ({posting.applications.length})
        </h2>
        {posting.applications.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No applicants yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {posting.applications.map((application) => (
              <ApplicantRow
                key={application.id}
                applicant={{
                  applicationId: application.id,
                  studentId: application.studentId,
                  fullName: application.student.fullName,
                  courseName: application.student.course.name,
                  county: application.student.county,
                  status: application.status,
                  appliedAt: application.appliedAt,
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
