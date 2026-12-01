import { prisma } from "@/lib/prisma";
import { workEvaluationReady, type EvaluationStore } from "@/lib/attachment-evaluation";
type Database = Pick<typeof prisma, "placement" | "attachmentAssessment" | "$queryRaw">;
type Transaction = <T>(work: (db: Database) => Promise<T>) => Promise<T>;
export function createEvaluationStore(db: Database = prisma, transaction?: Transaction): EvaluationStore {
  const atomic: Transaction = transaction ?? ((work) => prisma.$transaction((tx) => work(tx)));
  return {
    getPlacement: (id) => db.placement.findUnique({ where: { id }, include: { posting: { select: { type: true } }, logbookEntries: { select: { weekNumber: true, signedAt: true } } } }),
    getEvaluation: async (placementId, assessorType) => {
      const record = await db.attachmentAssessment.findUnique({ where: { placementId_assessorType: { placementId, assessorType } } });
      return record ? { ...record, rubricScores: record.rubricScores as Record<string, number>, submittedById: record.submittedById ?? "" } : null;
    },
    writeEvaluation: (placementId, assessorType, expectedRevision, input, actor) => atomic(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Placement" WHERE "id" = ${placementId} FOR UPDATE`;
      const authority = assessorType === "INDUSTRY"
        ? { companyId: actor.companyId ?? "", industrySupervisorId: actor.id, industrySupervisor: { role: "COMPANY" as const, companyId: actor.companyId ?? "" } }
        : { institutionId: actor.institutionId ?? "", academicSupervisorId: actor.id, academicSupervisor: { role: "INSTITUTION" as const, institutionId: actor.institutionId ?? "" } };
      const placement = await tx.placement.findFirst({ where: { id: placementId, posting: { type: "ATTACHMENT" }, status: { in: ["ACTIVE", "COMPLETED"] }, ...authority }, include: { logbookEntries: { select: { weekNumber: true, signedAt: true } } } });
      if (!placement || (assessorType === "INDUSTRY" && !workEvaluationReady(placement))) return false;
      const existing = await tx.attachmentAssessment.findUnique({ where: { placementId_assessorType: { placementId, assessorType } } });
      if ((existing?.revision ?? null) !== expectedRevision) return false;
      const data = { ...input, rubricScores: { ...input.rubricScores } };
      if (!existing) await tx.attachmentAssessment.create({ data: { ...data, placementId } });
      else await tx.attachmentAssessment.update({ where: { id: existing.id }, data: { ...data, revision: { increment: 1 } } });
      return true;
    }),
  };
}
