import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../../src/lib/prisma";
import { createLogbookStore } from "../../src/lib/logbook-store";
import { saveDailyRecord, signWeeklyRecord, WEEKDAYS } from "../../src/lib/weekly-logbook";

test("daily records and signatures persist securely in Postgres; the QA transaction rolls back", async () => {
  const rollback = new Error("ROLLBACK_LOGBOOK_QA");
  let verified = false;
  try {
    await prisma.$transaction(async (tx) => {
      const original = await tx.placement.findFirst({ where: { posting: { type: "ATTACHMENT" } }, include: { student: { include: { user: { select: { id: true, email: true } } } } } });
      assert.ok(original, "An existing placement is needed for this local integration check.");
      const supervisor = await tx.user.findFirst({ where: { companyId: original.companyId, role: "COMPANY" }, select: { id: true, email: true } });
      assert.ok(supervisor);
      const placement = await tx.placement.create({ data: { studentId: original.studentId, companyId: original.companyId, institutionId: original.institutionId, postingId: original.postingId, industrySupervisorId: supervisor.id, startDate: new Date("2026-11-02T00:00:00Z"), status: "ACTIVE" } });
      const store = createLogbookStore(tx);
      const studentActor = { id: original.student.user.id, role: "STUDENT", email: original.student.user.email, studentId: original.studentId };
      const supervisorActor = { id: supervisor.id, email: supervisor.email, role: "COMPANY", companyId: original.companyId };
      const days = WEEKDAYS.map((day) => ({ day, activities: "Integration check: practical work and collaboration.", learning: "Integration check: learned a new skill.", hours: 8 }));
      const draft = await saveDailyRecord(studentActor, { placementId: placement.id, weekNumber: 1, revision: 0, mode: "draft", days }, store);
      assert.ok(draft.success);
      let entry = await tx.logbookEntry.findUniqueOrThrow({ where: { placementId_weekNumber: { placementId: placement.id, weekNumber: 1 } } });
      assert.equal(entry.isSubmitted, false);
      assert.equal(entry.hours, 40);
      assert.equal((entry.dailyEntries as unknown[]).length, 5);
      assert.equal(await store.saveWeek(placement.id, 1, entry.revision, { dailyEntries: days, activities: "Unauthorized", hours: 40, dateFrom: entry.dateFrom, dateTo: entry.dateTo, isSubmitted: true, approvalStatus: "PENDING", submittedAt: new Date() }, "not-the-student"), false);
      assert.ok((await saveDailyRecord(studentActor, { placementId: placement.id, weekNumber: 1, revision: entry.revision, mode: "submit", days }, store)).success);
      entry = await tx.logbookEntry.findUniqueOrThrow({ where: { id: entry.id } });
      const request = { entryId: entry.id, revision: entry.revision, decision: "sign", signatureName: "QA Supervisor", consent: true, behaviourRating: 4, behaviourComment: "Good teamwork.", supervisorComment: "Reviewed the daily work and discussed progress with the student.", signatureImage: "" };
      const changedAssignment = await signWeeklyRecord(supervisorActor, request, { ...store, reviewWeek: async (...args) => { await tx.placement.update({ where: { id: placement.id }, data: { industrySupervisorId: null } }); return store.reviewWeek(...args); } });
      assert.ok(changedAssignment.error);
      assert.equal((await tx.logbookEntry.findUniqueOrThrow({ where: { id: entry.id } })).signedAt, null);
      await tx.placement.update({ where: { id: placement.id }, data: { industrySupervisorId: supervisor.id } });
      assert.ok((await signWeeklyRecord(supervisorActor, request, store)).success);
      const signed = await tx.logbookEntry.findUniqueOrThrow({ where: { id: entry.id } });
      assert.equal(signed.signatureUserId, supervisor.id);
      assert.equal(signed.signatureEmail, supervisor.email);
      assert.equal(signed.behaviourRating, 4);
      assert.ok(signed.signedAt);
      assert.match(signed.contentHash!, /^[a-f0-9]{64}$/);
      assert.equal(await store.reviewWeek(signed.id, signed.revision, { approvalStatus: "REJECTED" }, supervisor.id), false);
      assert.equal(await store.saveWeek(placement.id, 1, signed.revision, { dailyEntries: days, activities: "Must not overwrite", hours: 40, dateFrom: signed.dateFrom, dateTo: signed.dateTo, isSubmitted: false, approvalStatus: "PENDING", submittedAt: null }, studentActor.id), false);
      const schoolView = await tx.placement.findFirstOrThrow({ where: { id: placement.id, institutionId: original.institutionId }, include: { logbookEntries: true } });
      assert.equal(schoolView.logbookEntries[0].signatureName, signed.signatureName);
      verified = true;
      throw rollback;
    }, { timeout: 60000 });
    assert.fail("The QA transaction should always roll back.");
  } catch (error) {
    if (error !== rollback) throw error;
    assert.equal(verified, true);
  } finally { await prisma.$disconnect(); }
});
