type ExportUser = {
  email: string; role: string; createdAt: Date;
  studentProfile?: unknown; institution?: unknown; company?: unknown;
  [key: string]: unknown;
};
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}
function pick(value: unknown, keys: string[]) {
  const source = record(value);
  return Object.fromEntries(keys.filter((key) => key in source).map((key) => [key, source[key]]));
}
export function buildAccountExport(user: ExportUser, exportedAt = new Date()) {
  let profile: Record<string, unknown> | null = null;
  if (user.role === "STUDENT" && user.studentProfile) {
    const source = record(user.studentProfile);
    profile = {
      ...pick(source, ["fullName", "yearOfStudy", "county", "skills", "bio", "phone"]),
      institution: record(source.institution).name,
      course: record(source.course).name,
    };
  } else if (user.role === "COMPANY" && user.company) {
    profile = pick(user.company, ["name", "industry", "description", "county", "contactPersonName", "contactEmail"]);
  } else if (user.role === "INSTITUTION" && user.institution) {
    profile = pick(user.institution, ["name", "type", "county", "contactPersonName", "contactEmail", "emailDomains"]);
  }
  return { exportedAt: exportedAt.toISOString(), account: { email: user.email, role: user.role, createdAt: user.createdAt.toISOString() }, profile };
}
