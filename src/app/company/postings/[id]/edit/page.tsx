import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { PostingForm } from "@/components/postings/posting-form";

export default async function EditPostingPage({ params }: { params: Promise<{ id: string }> }) {
  const { companyId } = await requirePageCompanyStaff();
  const { id } = await params;

  const posting = await prisma.posting.findFirst({ where: { id, companyId } });
  if (!posting) notFound();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Edit posting</h1>
      <div className="mt-6">
        <PostingForm posting={posting} />
      </div>
    </main>
  );
}
