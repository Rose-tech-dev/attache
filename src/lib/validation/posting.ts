import * as z from "zod";
import { KENYAN_COUNTIES } from "@/lib/constants";

export const postingSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(20).max(4000),
  type: z.enum(["ATTACHMENT", "INTERNSHIP"]),
  county: z.enum(KENYAN_COUNTIES, "Select a valid county"),
  durationWeeks: z.coerce.number().int().min(1).max(52),
  stipend: z.coerce.number().int().min(0).max(1_000_000).optional().nullable(),
  slots: z.coerce.number().int().min(1).max(500),
  relevantFields: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "Add at least one relevant field")
    .max(15),
  applicationDeadline: z.coerce.date(),
});

export const postingStatusSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"]),
});

export type PostingInput = z.infer<typeof postingSchema>;
