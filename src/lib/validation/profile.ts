import * as z from "zod";
import { KENYAN_COUNTIES } from "@/lib/constants";

const county = z.enum(KENYAN_COUNTIES, "Select a valid county");

export const studentProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  courseId: z.uuid(),
  yearOfStudy: z.coerce.number().int().min(1).max(8),
  county,
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(30)
    .default([]),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^\+?254\d{9}$|^0\d{9}$/, "Enter a valid Kenyan phone number")
    .optional()
    .or(z.literal("")),
});

export const institutionProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(200),
  type: z.enum(["UNIVERSITY", "TVET", "COLLEGE"]),
  county,
  contactPersonName: z.string().trim().min(2).max(120),
  contactEmail: z.email(),
  emailDomainsRaw: z.string().trim().max(500).optional().or(z.literal("")),
});

export const companyProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(200),
  industry: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  county,
  contactPersonName: z.string().trim().min(2).max(120),
  contactEmail: z.email(),
});

export type StudentProfileUpdateInput = z.infer<typeof studentProfileUpdateSchema>;
export type InstitutionProfileUpdateInput = z.infer<typeof institutionProfileUpdateSchema>;
export type CompanyProfileUpdateInput = z.infer<typeof companyProfileUpdateSchema>;
