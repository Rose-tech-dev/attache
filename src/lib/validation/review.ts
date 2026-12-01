import * as z from "zod";

export const reviewSchema = z.object({
  companyId: z.uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type ReviewInput = z.infer<typeof reviewSchema>;
