"use server";

import { saveDailyLogbookAction, reviewWeeklyLogbookAction } from "@/lib/actions/daily-logbook";
import type { LogbookResult } from "@/lib/weekly-logbook";
export type ActionState = LogbookResult | undefined;

// Retain the action names for earlier forms; all writes now use the same
// daily-record validation, ownership checks, and signature requirements.
export async function createLogbookEntryAction(previous: ActionState, form: FormData): Promise<ActionState> {
  return saveDailyLogbookAction(previous ?? {}, form);
}
export async function reviewLogbookEntryAction(previous: ActionState, form: FormData): Promise<ActionState> {
  return reviewWeeklyLogbookAction(previous ?? {}, form);
}
