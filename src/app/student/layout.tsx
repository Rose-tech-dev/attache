import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { requirePageRole } from "@/lib/rbac";
export default async function RoleLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole("STUDENT");
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
