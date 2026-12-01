import { createHash } from "node:crypto";
import { z } from "zod";

export const LOGBOOK_WEEKS = 8;
export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"] as const;
export type DailyRecord = { day: typeof WEEKDAYS[number]; date?: string; activities: string; learning: string; hours: number };
export type LogbookActor = { id: string; role: string; email: string; studentId?: string; companyId?: string };
export type LogbookPlacement = { id: string; studentId: string; companyId: string; institutionId: string; industrySupervisorId: string | null; status: string; startDate: Date; posting: { type: string } };
export type WeeklyRecord = {
  id: string; placementId: string; weekNumber: number; revision: number; dailyEntries: unknown;
  activities: string; hours: number; approvalStatus: string; isSubmitted: boolean; signedAt: Date | null;
  dateFrom?: Date; dateTo?: Date; supervisorComment?: string | null; submittedAt?: Date | null;
  signatureUserId?: string | null; signatureName?: string | null; signatureEmail?: string | null; signatureImage?: string | null;
  behaviourRating?: number | null; behaviourComment?: string | null; contentHash?: string | null;
};
export type WeekWrite = { dailyEntries: DailyRecord[]; activities: string; hours: number; dateFrom: Date; dateTo: Date; isSubmitted: boolean; approvalStatus: "PENDING"; submittedAt: Date | null };
export type ReviewWrite = Partial<Pick<WeeklyRecord, "approvalStatus" | "isSubmitted" | "signedAt" | "signatureUserId" | "signatureName" | "signatureEmail" | "signatureImage" | "behaviourRating" | "behaviourComment" | "contentHash" | "supervisorComment">>;
export interface LogbookStore {
  getPlacement: (id: string) => Promise<LogbookPlacement | null>;
  getWeek: (placementId: string, weekNumber: number) => Promise<WeeklyRecord | null>;
  getRecord: (id: string) => Promise<{ record: WeeklyRecord; placement: LogbookPlacement } | null>;
  saveWeek: (placementId: string, weekNumber: number, expectedRevision: number | null, data: WeekWrite, actorId: string) => Promise<boolean>;
  reviewWeek: (id: string, expectedRevision: number, data: ReviewWrite, actorId: string) => Promise<boolean>;
}
export type LogbookResult = { error?: string; success?: string; fieldErrors?: Record<string, string[]>; placementId?: string; studentId?: string };

const daySchema = z.object({
  day: z.enum(WEEKDAYS), date: z.string().optional(),
  activities: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  learning: z.string().trim().max(1000).default(""),
  hours: z.coerce.number().int("Use whole hours.").min(0).max(24, "Hours must be between 0 and 24."),
});
const dailyWeekSchema = z.object({
  placementId: z.string().min(1), weekNumber: z.coerce.number().int().min(1).max(LOGBOOK_WEEKS),
  revision: z.coerce.number().int().min(0), mode: z.enum(["draft", "submit"]),
  days: z.array(daySchema).length(5, "Include Monday through Friday."),
}).superRefine((input, context) => {
  input.days.forEach((day, index) => {
    if (day.day !== WEEKDAYS[index]) context.addIssue({ code: "custom", path: ["days", index, "day"], message: "Include each weekday once, in order." });
    if (input.mode === "submit" && day.activities.length < 10) context.addIssue({ code: "custom", path: ["days", index, "activities"], message: "Describe this day’s work, or explain any absence (at least 10 characters)." });
  });
});
export function parseDailyWeek(input: unknown) { return dailyWeekSchema.safeParse(input); }
export function readDailyRecords(raw: unknown): DailyRecord[] {
  const parsed = z.array(daySchema).length(5).safeParse(raw);
  return parsed.success && parsed.data.every((day, index) => day.day === WEEKDAYS[index]) ? parsed.data : [];
}
export function getWeekDates(startDate: Date, weekNumber: number) {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Africa/Nairobi" }).formatToParts(startDate);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const monday = new Date(part("year") + "-" + part("month") + "-" + part("day") + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7) + (weekNumber - 1) * 7);
  return WEEKDAYS.map((day, index) => {
    const date = new Date(monday); date.setUTCDate(date.getUTCDate() + index);
    return { day, label: day[0].toUpperCase() + day.slice(1), date: date.toISOString().slice(0, 10) };
  });
}
export function isWeekEditable(record: WeeklyRecord | null): boolean {
  if (!record) return true;
  return !record.signedAt && (record.dailyEntries === null || !record.isSubmitted || record.approvalStatus === "REJECTED");
}
export function getCurrentLogbookWeek(startDate: Date, now = new Date()): number {
  const firstMonday = Date.parse(getWeekDates(startDate, 1)[0].date);
  const currentMonday = Date.parse(getWeekDates(now, 1)[0].date);
  return Math.max(1, Math.min(LOGBOOK_WEEKS, Math.round((currentMonday - firstMonday) / (7 * 24 * 60 * 60 * 1000)) + 1));
}
export function canSignWeek(actor: LogbookActor, placement: LogbookPlacement): boolean {
  return placement.posting.type === "ATTACHMENT" && actor.role === "COMPANY" && actor.companyId === placement.companyId && actor.id === placement.industrySupervisorId;
}
function validationErrors(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const path = issue.path;
    const key = path[0] === "days" && typeof path[1] === "number" ? (WEEKDAYS[path[1]] ?? "days") + (path[2] ? "." + String(path[2]) : "") : String(path[0] ?? "form");
    (result[key] ??= []).push(issue.message);
  }
  return result;
}
export async function saveDailyRecord(actor: LogbookActor, input: unknown, store: LogbookStore, now = new Date()): Promise<LogbookResult> {
  if (actor.role !== "STUDENT" || !actor.studentId) return { error: "Sign in as the student to fill this logbook." };
  const parsed = parseDailyWeek(input);
  if (!parsed.success) return { error: "Check the highlighted logbook fields.", fieldErrors: validationErrors(parsed.error) };
  const data = parsed.data;
  const placement = await store.getPlacement(data.placementId);
  if (!placement || placement.studentId !== actor.studentId) return { error: "Placement not found." };
  if (placement.posting.type !== "ATTACHMENT") return { error: "Logbooks are only available for attachments." };
  if (placement.status !== "ACTIVE") return { error: "Only active placements can have new or edited daily records." };
  const existing = await store.getWeek(placement.id, data.weekNumber);
  if (!isWeekEditable(existing)) return { error: existing?.signedAt ? "This week is signed and locked." : "This week is awaiting the supervisor’s signature. Ask them to return it if changes are needed." };
  if (existing && existing.revision !== data.revision) return { error: "This week changed in another tab. Reload before saving." };
  const dates = getWeekDates(placement.startDate, data.weekNumber);
  const dailyEntries = data.days.map((day, index) => ({ ...day, date: dates[index].date }));
  const result = await store.saveWeek(placement.id, data.weekNumber, existing?.revision ?? null, {
    dailyEntries, activities: dailyEntries.map((day, index) => dates[index].label + ": " + day.activities + (day.learning ? "\nLearning: " + day.learning : "")).join("\n\n"),
    hours: dailyEntries.reduce((sum, day) => sum + day.hours, 0),
    dateFrom: new Date(dates[0].date + "T00:00:00Z"), dateTo: new Date(dates[4].date + "T00:00:00Z"),
    isSubmitted: data.mode === "submit", approvalStatus: "PENDING", submittedAt: data.mode === "submit" ? now : null,
  }, actor.id);
  return result ? { success: data.mode === "submit" ? "Week submitted for the work supervisor’s signature." : "Daily draft saved. You can keep adding to it.", placementId: placement.id, studentId: placement.studentId } : { error: "This week changed while you were saving. Reload and try again." };
}
const signSchema = z.object({
  entryId: z.string().min(1), revision: z.coerce.number().int().min(0), decision: z.literal("sign"),
  signatureName: z.string().trim().min(3, "Enter your full name as your signature.").max(120),
  signatureImage: z.string().max(120000).regex(/^(?:data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+)?$/, "Use the signature pad or type your name.").default(""),
  consent: z.literal(true, { error: "Confirm that you reviewed this week." }),
  behaviourRating: z.coerce.number().int().min(1, "Choose a behaviour rating.").max(5),
  behaviourComment: z.string().trim().max(1000).default(""),
  supervisorComment: z.string().trim().min(10, "Add your weekly supervisor comment (at least 10 characters).").max(1000),
});
const returnSchema = z.object({ entryId: z.string().min(1), revision: z.coerce.number().int().min(0), decision: z.literal("return"), supervisorComment: z.string().trim().min(10, "Explain what the student should change (at least 10 characters).").max(1000) });
export async function signWeeklyRecord(actor: LogbookActor, input: unknown, store: LogbookStore, now = new Date()): Promise<LogbookResult> {
  const decision = input && typeof input === "object" ? (input as Record<string, unknown>).decision : null;
  const parsed = decision === "return" ? returnSchema.safeParse(input) : signSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the signature and review fields.", fieldErrors: validationErrors(parsed.error) };
  const found = await store.getRecord(parsed.data.entryId);
  if (!found || !canSignWeek(actor, found.placement)) return { error: "Only the assigned work supervisor can review and sign this week." };
  const { record, placement } = found;
  if (record.signedAt) return { error: "This week has already been signed and is locked." };
  if (!record.isSubmitted) return { error: "The student has not submitted this week yet." };
  if (record.revision !== parsed.data.revision) return { error: "The logbook changed. Reload it before signing." };
  let update: ReviewWrite;
  if (parsed.data.decision === "return") {
    update = { approvalStatus: "REJECTED", isSubmitted: false, supervisorComment: parsed.data.supervisorComment };
  } else {
    const daily = readDailyRecords(record.dailyEntries);
    if (daily.length !== 5 || daily.some((day) => day.activities.length < 10)) return { error: "All five daily records must be complete. Return the week so the student can add Monday–Friday details before you sign." };
    const signature = parsed.data;
    const contentHash = createHash("sha256").update(JSON.stringify({
      entryId: record.id, placementId: record.placementId, weekNumber: record.weekNumber, dailyEntries: record.dailyEntries,
      activities: record.activities, hours: record.hours, signatureName: signature.signatureName, signatureImage: signature.signatureImage || null,
      signatureUserId: actor.id, signatureEmail: actor.email, signedAt: now.toISOString(),
      behaviourRating: signature.behaviourRating, behaviourComment: signature.behaviourComment, supervisorComment: signature.supervisorComment,
    })).digest("hex");
    update = { approvalStatus: "APPROVED", signedAt: now, signatureUserId: actor.id, signatureEmail: actor.email,
      signatureName: signature.signatureName, signatureImage: signature.signatureImage || null,
      behaviourRating: signature.behaviourRating, behaviourComment: signature.behaviourComment || null,
      supervisorComment: signature.supervisorComment || null, contentHash };
  }
  const saved = await store.reviewWeek(record.id, record.revision, update, actor.id);
  return saved ? { success: parsed.data.decision === "return" ? "Week returned to the student for changes." : "Week signed. The student and school can now see your signature and behaviour rating.", placementId: placement.id, studentId: placement.studentId } : { error: "The record or assigned supervisor changed. Reload before trying again." };
}
