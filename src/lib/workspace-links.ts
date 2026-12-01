export type WorkspaceRole = "student" | "company" | "institution";
export const WORKSPACE_LINKS = {
  student: [
    { key: "dashboard", href: "/student/dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "postings", href: "/student/postings", label: "Browse postings", icon: "search" },
    { key: "applications", href: "/student/applications", label: "My applications", icon: "applications" },
    { key: "placement", href: "/student/placement", label: "My placement", icon: "placement" },
    { key: "logbook", href: "/student/logbook", label: "Attachment logbook", icon: "logbook" },
    { key: "profile", href: "/student/profile", label: "Profile", icon: "profile" },
  ],
  company: [
    { key: "dashboard", href: "/company/dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "postings", href: "/company/postings", label: "My postings", icon: "placement" },
    { key: "interns", href: "/company/interns", label: "Student placements", icon: "people" },
    { key: "partnerships", href: "/company/partnerships", label: "Partnerships", icon: "partners" },
    { key: "profile", href: "/company/profile", label: "Company profile", icon: "profile" },
  ],
  institution: [
    { key: "dashboard", href: "/institution/dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "students", href: "/institution/students", label: "Students", icon: "people" },
    { key: "partnerships", href: "/institution/partnerships", label: "Partnerships", icon: "partners" },
    { key: "profile", href: "/institution/profile", label: "Institution profile", icon: "profile" },
  ],
} as const;
export function workspaceRole(role: string): WorkspaceRole {
  return role === "COMPANY" ? "company" : role === "INSTITUTION" ? "institution" : "student";
}

export function getWorkspaceLinks(role: WorkspaceRole, logbookAvailable = true) {
  return WORKSPACE_LINKS[role].filter((item) => role !== "student" || logbookAvailable || item.key !== "logbook");
}
