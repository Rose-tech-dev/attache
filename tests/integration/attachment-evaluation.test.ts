import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../../src/lib/prisma";
import { createEvaluationStore } from "../../src/lib/attachment-evaluation-store";
import { submitAttachmentEvaluation } from "../../src/lib/attachment-evaluation";
import { WORK_CONDUCT_CRITERIA, SCHOOL_SUPERVISION_CRITERIA } from "../../src/lib/attachment-rubric";

test("school observations and conduct grades persist with assessor ownership, then all QA data rolls back", async () => {
  const rollback = new Error("ROLLBACK_ATTACHMENT_EVALUATION_QA");
  let fixtureId = "";
  try {
    await prisma.$transaction(async (tx) => {
      const original = await tx.placement.findFirst({ where: { posting: { type: "ATTACHMENT" } } });
      assert.ok(original);
      const [work, school] = await Promise.all([
        tx.user.findFirst({ where: { companyId: original.companyId, role: "COMPANY" }, select: { id: true, email: true } }),
        tx.user.findFirst({ where: { institutionId: original.institutionId, role: "INSTITUTION" }, select: { id: true, email: true } }),
      ]);
      assert.ok(work); assert.ok(school);
      const placement = await tx.placement.create({ data: { studentId: original.studentId, institutionId: original.institutionId, companyId: original.companyId, postingId: original.postingId, academicSupervisorId: school.id, industrySupervisorId: work.id, startDate: new Date("2026-10-01"), status: "COMPLETED" } });
      fixtureId = placement.id;
      const store = createEvaluationStore(tx, (action) => action(tx));
      const workActor = { id: work.id, email: work.email, role: "COMPANY", companyId: original.companyId };
      const schoolActor = { id: school.id, email: school.email, role: "INSTITUTION", institutionId: original.institutionId };
      const workInput = { placementId: placement.id, revision: 0, assessorName: "QA Work Supervisor", comments: "QA final work-supervisor conduct evaluation.", rubricScores: Object.fromEntries(WORK_CONDUCT_CRITERIA.map((criterion) => [criterion.key, 4])) };
      const schoolInput = { placementId: placement.id, revision: 0, assessorName: "QA School Assessor", assessedOn: "2026-11-20", observations: "QA observed practical work and an explanation of course knowledge.", comments: "QA school supervision and feedback for the student.", rubricScores: Object.fromEntries(SCHOOL_SUPERVISION_CRITERIA.map((criterion) => [criterion.key, 8])) };
      const raced = await submitAttachmentEvaluation(schoolActor, "ACADEMIC", schoolInput, { ...store, writeEvaluation: async (...args) => { await tx.placement.update({ where: { id: placement.id }, data: { academicSupervisorId: null } }); return store.writeEvaluation(...args); } }, new Date("2026-12-01"));
      assert.ok(raced.error);
      assert.equal(await tx.attachmentAssessment.count({ where: { placementId: placement.id } }), 0);
      await tx.placement.update({ where: { id: placement.id }, data: { academicSupervisorId: school.id } });
      assert.ok((await submitAttachmentEvaluation(schoolActor, "ACADEMIC", schoolInput, store, new Date("2026-12-01"))).success);
      assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", workInput, store, new Date("2026-12-01"))).success);
      const rows = await tx.attachmentAssessment.findMany({ where: { placementId: placement.id } });
      assert.equal(rows.length, 2);
      const academic = rows.find((row) => row.assessorType === "ACADEMIC")!;
      assert.equal(academic.observations, schoolInput.observations);
      assert.equal(academic.totalScore, 40);
      assert.equal(academic.submittedById, school.id);
      assert.equal(academic.assessorEmail, school.email);
      assert.equal(rows.find((row) => row.assessorType === "INDUSTRY")!.totalScore, 40);
      assert.ok((await submitAttachmentEvaluation(schoolActor, "ACADEMIC", { ...schoolInput, revision: 9 }, store)).error);
      const internshipPosting = await tx.posting.findFirst({ where: { type: "INTERNSHIP" } });
      assert.ok(internshipPosting);
      const internship = await tx.placement.create({ data: { studentId: original.studentId, institutionId: original.institutionId, companyId: internshipPosting.companyId, postingId: internshipPosting.id, academicSupervisorId: school.id, startDate: new Date("2026-10-01"), status: "ACTIVE" } });
      assert.ok((await submitAttachmentEvaluation(schoolActor, "ACADEMIC", { ...schoolInput, placementId: internship.id }, store)).error);
      assert.equal(await tx.attachmentAssessment.count({ where: { placementId: internship.id } }), 0);
      throw rollback;
    }, { timeout: 60000 });
  } catch (error) { if (error !== rollback) throw error; }
  finally { await prisma.$disconnect(); }
  if (fixtureId) assert.equal(await prisma.placement.count({ where: { id: fixtureId } }), 0);
  await prisma.$disconnect();
});
