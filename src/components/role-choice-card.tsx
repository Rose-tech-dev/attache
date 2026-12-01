import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness, GraduationCap, Landmark } from "lucide-react";

const roles = {
  student: {
    id: "students", title: "Students",
    description: "Find attachments and internships, keep your logbook, track your placement.",
    cta: "Join as a student", icon: GraduationCap,
  },
  institution: {
    id: "institutions", title: "Institutions",
    description: "Universities and TVET colleges placing and supervising students.",
    cta: "Connect your institution", icon: Landmark,
  },
  company: {
    id: "companies", title: "Companies",
    description: "Post openings, review applicants, and supervise interns.",
    cta: "Find your next intern", icon: BriefcaseBusiness,
  },
} as const;

export function RoleChoiceCard({ role }: { role: keyof typeof roles }) {
  const item = roles[role];
  const Icon = item.icon;
  return (
    <Link href={"/register/" + role} id={item.id} className={"role-choice role-choice--" + role}>
      <div className="role-choice__copy">
        <h3><span className="highlight">{item.title}</span></h3>
        <p className="role-choice__description">{item.description}</p>
        <span className="role-choice__cta">
          <span className="circle-arrow"><ArrowUpRight size={25} strokeWidth={1.8} aria-hidden="true" /></span>
          {item.cta}
        </span>
      </div>
      <Icon className="role-choice__icon" aria-hidden="true" />
    </Link>
  );
}
