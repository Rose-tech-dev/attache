import { prisma } from "@/lib/prisma";
import { StudentRegisterForm } from "@/components/register/student-form";

export default async function RegisterStudentPage() {
  const [institutions, courses] = await Promise.all([
    prisma.institution.findMany({
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.course.findMany({
      select: { id: true, name: true, level: true, institutionId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <main className="site-container signup-page flex flex-col gap-7">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Student sign up
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Use your institution email if you have one — we&apos;ll recognize it automatically.
        </p>
      </div>

      <StudentRegisterForm institutions={institutions} courses={courses} />
    </main>
  );
}
