import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { requirePageRole } from "@/lib/rbac";
export default async function RoleLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole("INSTITUTION");
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
