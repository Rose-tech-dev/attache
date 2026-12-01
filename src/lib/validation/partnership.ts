import * as z from "zod";

export const partnershipSchema = z.object({
  companyId: z.uuid(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional().nullable(),
  slotsOffered: z.coerce.number().int().min(1).max(1000),
  contactPerson: z.string().trim().min(2).max(120),
});

export const partnershipStatusSchema = z.object({
  status: z.enum(["PROPOSED", "ACTIVE", "ENDED"]),
});

export type PartnershipInput = z.infer<typeof partnershipSchema>;
