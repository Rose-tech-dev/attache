export type EvaluationType = "ACADEMIC" | "INDUSTRY";
export const WORK_CONDUCT_CRITERIA = [
  { key: "attendance", label: "Attendance", description: "Attends the agreed working days and communicates absences." },
  { key: "punctuality", label: "Punctuality", description: "Arrives on time and meets agreed deadlines." },
  { key: "professionalConduct", label: "Professional behaviour and respect", description: "Treats colleagues, customers and supervisors respectfully." },
  { key: "workplaceDress", label: "Workplace dressing and PPE", description: "Follows agreed, role-appropriate dress and protective-equipment requirements." },
  { key: "communication", label: "Communication", description: "Communicates clearly, listens, and asks for help when needed." },
  { key: "teamwork", label: "Teamwork and cooperation", description: "Works constructively with other people." },
  { key: "initiative", label: "Initiative and willingness to learn", description: "Shows curiosity, accepts feedback, and takes appropriate initiative." },
  { key: "reliability", label: "Responsibility and reliability", description: "Follows through on assigned duties and uses resources responsibly." },
  { key: "workQuality", label: "Quality of assigned work", description: "Completes work carefully and to the agreed standard." },
  { key: "workplaceRules", label: "Safety, confidentiality and workplace rules", description: "Follows the rules and safe practices relevant to the role." },
] as const;
export const SCHOOL_SUPERVISION_CRITERIA = [
  { key: "courseKnowledge", label: "Application of course knowledge", description: "Connects learning from the course with the work being done." },
  { key: "practicalCompetence", label: "Practical and technical competence", description: "Demonstrates relevant practical skills during supervision." },
  { key: "learningProgress", label: "Learning progress and problem-solving", description: "Explains learning, challenges and ways of solving problems." },
  { key: "workDocumentation", label: "Quality of work and attachment records", description: "Presents work and maintains clear, accurate attachment records." },
  { key: "professionalCommunication", label: "Professional conduct and communication", description: "Demonstrates respectful conduct and communicates their work clearly." },
] as const;
export function evaluationCriteria(type: EvaluationType) {
  return type === "INDUSTRY" ? WORK_CONDUCT_CRITERIA : SCHOOL_SUPERVISION_CRITERIA;
}
export const EVALUATION_MAX_SCORE = 50;
