import { signOut } from "@/lib/auth";
import { LogOut } from "lucide-react";

export function SignOutButton({ className = "", withIcon = false }: { className?: string; withIcon?: boolean }) {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      <button
        type="submit"
        className={`text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 ${className}`}
      >
        {withIcon && <LogOut size={19} strokeWidth={1.5} aria-hidden="true" />}
        Sign out
      </button>
    </form>
  );
}
