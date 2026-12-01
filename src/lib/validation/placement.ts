import * as z from "zod";

export const placementConfirmSchema = z.object({
  applicationId: z.uuid(),
  startDate: z.coerce.date(),
  academicSupervisorId: z.uuid().optional().or(z.literal("")),
  industrySupervisorId: z.uuid().optional().or(z.literal("")),
});

export const placementSupervisorSchema = z.object({
  academicSupervisorId: z.uuid().optional().or(z.literal("")),
  industrySupervisorId: z.uuid().optional().or(z.literal("")),
});

export const placementStatusSchema = z.object({
  status: z.enum(["ACTIVE", "COMPLETED", "TERMINATED"]),
  endDate: z.coerce.date().optional(),
});

export type PlacementConfirmInput = z.infer<typeof placementConfirmSchema>;
