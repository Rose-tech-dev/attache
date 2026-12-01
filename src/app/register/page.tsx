import Link from "next/link";
import { RoleChoiceCard } from "@/components/role-choice-card";

export default function RegisterPage() {
  return (
    <main className="site-container registration-page">
      <h1><span className="highlight">Create an account</span></h1>
      <p>Choose the option that describes you.</p>
      <div className="role-grid">
        <RoleChoiceCard role="student" /><RoleChoiceCard role="institution" /><RoleChoiceCard role="company" />
      </div>
      <p className="registration-footer">Already have an account? <Link href="/login" className="text-link text-foreground">Sign in</Link></p>
    </main>
  );
}
