import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPlacementDuration } from "@/lib/duration";
import { formatCombinedAssessment } from "@/lib/attachment-report";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  const { id } = await context.params;
  const staff = await prisma.user.findUnique({ where: { id: session.user.id }, select: { companyId: true, institutionId: true } });
  const scope = session.user.role === "INSTITUTION" && staff?.institutionId ? { institutionId: staff.institutionId } : session.user.role === "COMPANY" && staff?.companyId ? { companyId: staff.companyId } : null;
  if (!scope) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const placement = await prisma.placement.findFirst({ where: { id, ...scope }, include: { student: { select: { fullName: true } }, company: { select: { name: true } }, institution: { select: { name: true } }, posting: { select: { title: true, type: true } }, assessments: true, attachmentAssessments: true } });
  if (!placement) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const text = formatCombinedAssessment({ student: placement.student.fullName, institution: placement.institution.name, company: placement.company.name, posting: placement.posting.title, type: placement.posting.type, duration: formatPlacementDuration(placement.startDate, placement.endDate) }, placement.attachmentAssessments, placement.assessments);
  return new NextResponse(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": 'attachment; filename="assessment-' + placement.id + '.txt"', "Cache-Control": "private, no-store" } });
}
