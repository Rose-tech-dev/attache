import { requirePageCompanyStaff } from "@/lib/rbac";
import { PostingForm } from "@/components/postings/posting-form";

export default async function NewPostingPage() {
  await requirePageCompanyStaff();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">New posting</h1>
      <div className="mt-6">
        <PostingForm />
      </div>
    </main>
  );
}
