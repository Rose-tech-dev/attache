import { cache } from "react";
import { requirePageSession } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { workspaceRole } from "./workspace-links";

export const getWorkspaceIdentity = cache(async () => {
  const session = await requirePageSession();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: {
      email: true, role: true,
      studentProfile: { select: { fullName: true, institution: { select: { name: true } }, placements: { where: { status: "ACTIVE" }, select: { id: true }, take: 1 }, _count: { select: { placements: { where: { posting: { type: "ATTACHMENT" } } } } } } },
      company: { select: { name: true, contactPersonName: true } },
      institution: { select: { name: true, contactPersonName: true } },
    },
  });
  const organization = user.role === "STUDENT" ? user.studentProfile?.institution.name : user.role === "COMPANY" ? user.company?.name : user.institution?.name;
  const name = user.role === "STUDENT" ? user.studentProfile?.fullName : user.role === "COMPANY" ? user.company?.contactPersonName : user.institution?.contactPersonName;
  const logbookAvailable = user.role !== "STUDENT" || !user.studentProfile?.placements.length || user.studentProfile._count.placements > 0;
  return { logbookAvailable, name: name || user.email.split("@")[0], organization: organization || "Complete your profile", email: user.email, role: workspaceRole(user.role) };
});
