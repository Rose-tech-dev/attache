import * as z from "zod";
import { KENYAN_COUNTIES } from "@/lib/constants";

const county = z.enum(KENYAN_COUNTIES, "Select a valid county");

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/[0-9]/, "Password must include a number");

const email = z.email("Enter a valid email address").max(254).transform((v) => v.toLowerCase().trim());

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(1024, "Password is too long"),
});

export const registerStudentSchema = z.object({
  email,
  password,
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  institutionName: z.string().trim().min(2, "Enter your institution name").max(200),
  institutionType: z.enum(["UNIVERSITY", "TVET", "COLLEGE"]).optional().or(z.literal("")),
  institutionCounty: county.optional().or(z.literal("")),
  institutionContactPerson: z.string().trim().max(120).optional().or(z.literal("")),
  institutionContactEmail: z.string().trim().email("Enter a valid institution contact email").max(254).optional().or(z.literal("")),
  courseId: z.uuid("Select a course"),
  yearOfStudy: z.coerce.number().int().min(1).max(8),
  county,
  phone: z
    .string()
    .trim()
    .regex(/^\+?254\d{9}$|^0\d{9}$/, "Enter a valid Kenyan phone number")
    .optional()
    .or(z.literal("")),
});

export const registerInstitutionSchema = z.object({
  email,
  password,
  name: z.string().trim().min(2, "Enter the institution name").max(200),
  type: z.enum(["UNIVERSITY", "TVET", "COLLEGE"], "Select an institution type"),
  county,
  contactPersonName: z.string().trim().min(2).max(120),
  // Optional comma-separated list of the institution's own email domains,
  // used to auto-recognize students at registration.
  emailDomainsRaw: z.string().trim().max(500).optional().or(z.literal("")),
});

export const registerCompanySchema = z.object({
  email,
  password,
  name: z.string().trim().min(2, "Enter the company name").max(200),
  industry: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10, "Add a short description (min 10 characters)").max(2000),
  county,
  contactPersonName: z.string().trim().min(2).max(120),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type RegisterInstitutionInput = z.infer<typeof registerInstitutionSchema>;
export type RegisterCompanyInput = z.infer<typeof registerCompanySchema>;
