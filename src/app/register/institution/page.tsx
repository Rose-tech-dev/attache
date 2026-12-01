import { InstitutionRegisterForm } from "@/components/register/institution-form";

export default function RegisterInstitutionPage() {
  return (
    <main className="site-container signup-page flex flex-col gap-7">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Institution sign up
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          For universities, TVET colleges, and other training institutions.
        </p>
      </div>
      <InstitutionRegisterForm />
    </main>
  );
}
