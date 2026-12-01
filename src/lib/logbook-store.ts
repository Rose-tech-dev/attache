import { prisma } from "@/lib/prisma";
import { type LogbookStore } from "@/lib/weekly-logbook";
import type { Prisma } from "@/generated/prisma/client";

type LogbookDatabase = Pick<typeof prisma, "placement" | "logbookEntry">;
export function createLogbookStore(db: LogbookDatabase = prisma): LogbookStore {
  return {
    getPlacement: (id) => db.placement.findUnique({ where: { id }, select: { id: true, studentId: true, companyId: true, institutionId: true, industrySupervisorId: true, status: true, startDate: true, posting: { select: { type: true } } } }),
    getWeek: (placementId, weekNumber) => db.logbookEntry.findUnique({ where: { placementId_weekNumber: { placementId, weekNumber } } }),
    getRecord: async (id) => {
      const record = await db.logbookEntry.findUnique({ where: { id }, include: { placement: { include: { posting: { select: { type: true } } } } } });
      return record ? { record, placement: record.placement } : null;
    },
    saveWeek: async (placementId, weekNumber, expectedRevision, input, actorId) => {
      const data = { ...input, dailyEntries: input.dailyEntries.map((day) => ({ ...day })) };
      if (expectedRevision === null) {
        const owned = await db.placement.findFirst({ where: { id: placementId, status: "ACTIVE", posting: { type: "ATTACHMENT" }, student: { userId: actorId } }, select: { id: true } });
        if (!owned) return false;
        try {
          await db.logbookEntry.create({ data: { ...data, placementId, weekNumber } });
          return true;
        } catch (error) {
          if (error && typeof error === "object" && "code" in error && error.code === "P2002") return false;
          throw error;
        }
      }
      return (await db.logbookEntry.updateMany({
        where: { placementId, weekNumber, revision: expectedRevision, signedAt: null, placement: { status: "ACTIVE", posting: { type: "ATTACHMENT" }, student: { userId: actorId } } },
        data: { ...data, revision: { increment: 1 } },
      })).count === 1;
    },
    reviewWeek: async (id, revision, input, actorId) => (await db.logbookEntry.updateMany({
      where: { id, revision, signedAt: null, isSubmitted: true, placement: { posting: { type: "ATTACHMENT" }, industrySupervisorId: actorId, company: { staff: { some: { id: actorId, role: "COMPANY" } } } } },
      data: { ...input, approvalStatus: input.approvalStatus as Prisma.EnumLogbookApprovalStatusFieldUpdateOperationsInput["set"], revision: { increment: 1 } },
    })).count === 1,
  };
}
