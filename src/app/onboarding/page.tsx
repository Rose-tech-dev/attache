import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <main className="mx-auto flex flex-1 max-w-md flex-col justify-center gap-4 px-4 py-10 text-center">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
        Your account needs attention
      </h1>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        We couldn&apos;t find a complete profile for your account. This shouldn&apos;t normally
        happen — please contact support, or sign out and register again.
      </p>
    </main>
  );
}
