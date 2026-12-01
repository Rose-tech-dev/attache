import { z } from "zod";
import { hashPassword, verifyPassword } from "./password";

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(1024),
  newPassword: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.")
    .regex(/[a-zA-Z]/, "Include at least one letter.").regex(/[0-9]/, "Include at least one number."),
  confirmPassword: z.string().min(1, "Confirm your new password.").max(72),
}).refine((value) => value.newPassword === value.confirmPassword, {
  path: ["confirmPassword"], message: "Your new passwords do not match.",
}).refine((value) => value.currentPassword !== value.newPassword, {
  path: ["newPassword"], message: "Choose a password different from your current one.",
});
export type PasswordChangeResult = {
  success?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"currentPassword" | "newPassword" | "confirmPassword", string[]>>;
};
export interface PasswordStore {
  findHash: (actorId: string) => Promise<string | null>;
  replaceHash: (actorId: string, expectedHash: string, newHash: string) => Promise<boolean>;
}
export async function changePassword(actorId: string, input: unknown, store: PasswordStore): Promise<PasswordChangeResult> {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const previous = await store.findHash(actorId);
  if (!previous) return { error: "Your account could not be found. Please sign in again." };
  let matches = false;
  try { matches = await verifyPassword(previous, parsed.data.currentPassword); } catch { /* Reject invalid stored hashes. */ }
  if (!matches) return { fieldErrors: { currentPassword: ["Your current password is incorrect."] } };
  const next = await hashPassword(parsed.data.newPassword);
  if (!await store.replaceHash(actorId, previous, next)) return { error: "Your password changed during this request. Please try again." };
  return { success: true };
}
