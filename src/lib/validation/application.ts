import * as z from "zod";

export const applicationStatusSchema = z.object({
  status: z.enum(["SHORTLISTED", "ACCEPTED", "REJECTED"]),
});

export type ApplicationStatusInput = z.infer<typeof applicationStatusSchema>;
