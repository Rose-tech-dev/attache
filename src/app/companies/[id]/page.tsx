import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ReviewForm } from "@/components/review/review-form";

export default async function CompanyPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      reviews: { orderBy: { createdAt: "desc" }, include: { student: true } },
      postings: { where: { status: "OPEN" }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!company) notFound();

  const session = await auth();
  let eligibleToReview = false;
  let existingRating: number | undefined;

  if (session?.user?.role === "STUDENT") {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: session.user.id } });
    if (profile) {
      const [placement, review] = await Promise.all([
        prisma.placement.findFirst({ where: { studentId: profile.id, companyId: company.id } }),
        prisma.review.findUnique({
          where: { studentId_companyId: { studentId: profile.id, companyId: company.id } },
        }),
      ]);
      eligibleToReview = !!placement;
      existingRating = review?.rating;
    }
  }

  const averageRating =
    company.reviews.length > 0
      ? company.reviews.reduce((sum, r) => sum + r.rating, 0) / company.reviews.length
      : null;

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{company.name}</h1>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        {company.industry} · {company.county}
      </p>
      {averageRating !== null && (
        <p className="mt-1 text-sm text-amber-600 dark:text-amber-400">
          {"★".repeat(Math.round(averageRating))}
          {"☆".repeat(5 - Math.round(averageRating))} {averageRating.toFixed(1)} ({company.reviews.length} review
          {company.reviews.length === 1 ? "" : "s"})
        </p>
      )}
      <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">{company.description}</p>

      {company.postings.length > 0 && (
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Open postings</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {company.postings.map((posting) => (
              <li key={posting.id} className="text-sm text-gray-700 dark:text-gray-300">
                {posting.title} — {posting.county}
              </li>
            ))}
          </ul>
        </div>
      )}

      {eligibleToReview && (
        <div className="mt-6">
          <ReviewForm companyId={company.id} existingRating={existingRating} />
        </div>
      )}

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Reviews</h2>
        {company.reviews.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No reviews yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {company.reviews.map((review) => (
              <li key={review.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </p>
                {review.comment && <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{review.comment}</p>}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {review.student.fullName} · {review.createdAt.toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
