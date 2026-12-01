import * as z from "zod";
import { ASSESSMENT_CRITERIA } from "@/lib/constants";

const criteriaKeys = ASSESSMENT_CRITERIA.map((c) => c.key) as [string, ...string[]];

export const assessmentSchema = z.object({
  rubricScores: z
    .record(z.enum(criteriaKeys), z.coerce.number().int().min(0).max(10))
    .refine((scores) => criteriaKeys.every((key) => key in scores), {
      message: "All rubric criteria must be scored",
    }),
  comments: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type AssessmentInput = z.infer<typeof assessmentSchema>;
