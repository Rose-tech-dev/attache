"use server";

import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { changePassword, type PasswordChangeResult } from "@/lib/account-settings";
import { createPasswordStore } from "@/lib/password-store";

export async function changePasswordAction(_previous: PasswordChangeResult, form: FormData): Promise<PasswordChangeResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again to change your password." };
  const rate = await checkRateLimit("password-change:" + session.user.id, { limit: 5, windowSeconds: 300 });
  if (!rate.allowed) return { error: "Too many attempts. Please try again in " + rate.retryAfterSeconds + " seconds." };
  let result: PasswordChangeResult;
  try {
    result = await changePassword(session.user.id, {
      currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword"), confirmPassword: form.get("confirmPassword"),
    }, createPasswordStore(prisma));
  } catch { return { error: "We couldn't update your password. Please try again." }; }
  if (result.success) await signOut({ redirectTo: "/login?passwordChanged=1" });
  return result;
}

export async function revokeAllSessionsAction(): Promise<PasswordChangeResult> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (!(await checkRateLimit("revoke-sessions:" + session.user.id, { limit: 5, windowSeconds: 300 })).allowed) return { error: "Too many requests. Please try again in a few minutes." };
  try {
    const changed = await prisma.user.updateMany({ where: { id: session.user.id, role: session.user.role }, data: { sessionVersion: { increment: 1 } } });
    if (changed.count !== 1) return { error: "Your account could not be found. Please sign in again." };
  } catch { return { error: "We couldn't sign out your devices. Please try again." }; }
  await signOut({ redirectTo: "/login?signedOut=1" });
  return { success: true };
}
