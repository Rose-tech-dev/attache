import * as z from "zod";

export const logbookEntrySchema = z
  .object({
    weekNumber: z.coerce.number().int().min(1).max(104),
    dateFrom: z.coerce.date(),
    dateTo: z.coerce.date(),
    activities: z.string().trim().min(10, "Describe the week's activities (min 10 characters)").max(4000),
    hours: z.coerce.number().int().min(0).max(168),
  })
  .refine((data) => data.dateTo >= data.dateFrom, {
    message: "End date must be on or after the start date",
    path: ["dateTo"],
  });

export const logbookApprovalSchema = z.object({
  approvalStatus: z.enum(["APPROVED", "REJECTED"]),
  supervisorComment: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type LogbookEntryInput = z.infer<typeof logbookEntrySchema>;
