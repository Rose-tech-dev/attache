export const KENYAN_COUNTIES = [
  "Mombasa", "Kwale", "Kilifi", "Tana River", "Lamu", "Taita-Taveta",
  "Garissa", "Wajir", "Mandera", "Marsabit", "Isiolo", "Meru",
  "Tharaka-Nithi", "Embu", "Kitui", "Machakos", "Makueni", "Nyandarua",
  "Nyeri", "Kirinyaga", "Murang'a", "Kiambu", "Turkana", "West Pokot",
  "Samburu", "Trans Nzoia", "Uasin Gishu", "Elgeyo-Marakwet", "Nandi",
  "Baringo", "Laikipia", "Nakuru", "Narok", "Kajiado", "Kericho",
  "Bomet", "Kakamega", "Vihiga", "Bungoma", "Busia", "Siaya",
  "Kisumu", "Homa Bay", "Migori", "Kisii", "Nyamira", "Nairobi",
] as const;

// Domains that are never eligible for employer domainVerified=true, since
// they're free/consumer webmail rather than a corporate domain.
export const FREE_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
  "mail.com",
  "yandex.com",
  "zoho.com",
] as const;

export const MAX_UPLOAD_SIZE_BYTES =
  Number(process.env.MAX_UPLOAD_SIZE_MB ?? 5) * 1024 * 1024;

// Shared rubric used by both academic and industry assessments. Each
// criterion is scored 0-10; totalScore is the sum, out of 50.
export const ASSESSMENT_CRITERIA = [
  { key: "punctuality", label: "Punctuality & attendance" },
  { key: "professionalism", label: "Professionalism & conduct" },
  { key: "technicalSkill", label: "Technical / practical skill" },
  { key: "communication", label: "Communication & teamwork" },
  { key: "initiative", label: "Initiative & problem-solving" },
] as const;

export const ASSESSMENT_MAX_SCORE = ASSESSMENT_CRITERIA.length * 10;

export const DASHBOARD_BY_ROLE = {
  STUDENT: "/student/dashboard",
  INSTITUTION: "/institution/dashboard",
  COMPANY: "/company/dashboard",
} as const;

export const PROFILE_BY_ROLE = {
  STUDENT: "/student/profile",
  INSTITUTION: "/institution/profile",
  COMPANY: "/company/profile",
} as const;
