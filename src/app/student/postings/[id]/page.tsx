import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePageStudentProfile } from "@/lib/rbac";
import { ApplyButton } from "@/components/postings/apply-button";

export default async function StudentPostingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await requirePageStudentProfile();
  const { id } = await params;

  const posting = await prisma.posting.findUnique({
    where: { id },
    include: { company: true },
  });
  if (!posting) notFound();

  const existingApplication = await prisma.application.findUnique({
    where: { studentId_postingId: { studentId: profile.id, postingId: posting.id } },
  });

  const deadlinePassed = posting.applicationDeadline < new Date();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{posting.title}</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        <Link href={`/companies/${posting.company.id}`} className="font-medium text-emerald-600 dark:text-emerald-400">
          {posting.company.name}
        </Link>
      </p>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {posting.type} · {posting.county} · {posting.durationWeeks} weeks
        {posting.stipend ? ` · KES ${posting.stipend.toLocaleString()}/mo` : " · Unpaid/unspecified"}
      </p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {posting.slots} slot{posting.slots === 1 ? "" : "s"} · Apply by{" "}
        {posting.applicationDeadline.toLocaleDateString()}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {posting.relevantFields.map((field) => (
          <span
            key={field}
            className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            {field}
          </span>
        ))}
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{posting.description}</p>

      <div className="mt-6">
        {existingApplication ? (
          <p className="rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            You applied — status: <strong>{existingApplication.status}</strong>
          </p>
        ) : posting.status !== "OPEN" || deadlinePassed ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This posting is no longer accepting applications.
          </p>
        ) : (
          <ApplyButton postingId={posting.id} />
        )}
      </div>
    </main>
  );
}
