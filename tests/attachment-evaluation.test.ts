import test from "node:test";
import assert from "node:assert/strict";
import { WORK_CONDUCT_CRITERIA, SCHOOL_SUPERVISION_CRITERIA } from "../src/lib/attachment-rubric";
import { submitAttachmentEvaluation, type EvaluationStore, type EvaluationPlacement, type EvaluationRecord } from "../src/lib/attachment-evaluation";

const placement: EvaluationPlacement = { id: "placement", studentId: "student", institutionId: "school", companyId: "company", academicSupervisorId: "school-assessor", industrySupervisorId: "work-supervisor", status: "ACTIVE", startDate: new Date("2026-10-01T00:00:00Z"), posting: { type: "ATTACHMENT" }, logbookEntries: Array.from({ length: 8 }, (_, index) => ({ weekNumber: index + 1, signedAt: new Date("2026-12-01") })) };
const workActor = { id: "work-supervisor", role: "COMPANY", email: "work@example.test", companyId: "company" };
const schoolActor = { id: "school-assessor", role: "INSTITUTION", email: "school@example.test", institutionId: "school" };
const workInput = { placementId: "placement", revision: 0, assessorName: "Example Work Supervisor", comments: "The student worked reliably and cooperated with the team.", rubricScores: Object.fromEntries(WORK_CONDUCT_CRITERIA.map((criterion) => [criterion.key, 4])) };
const schoolInput = { placementId: "placement", revision: 0, assessorName: "Example School Assessor", assessedOn: "2026-11-20", observations: "Observed the student demonstrating practical skills and explaining the assigned work.", comments: "Continue practising documentation and applying the course knowledge.", rubricScores: Object.fromEntries(SCHOOL_SUPERVISION_CRITERIA.map((criterion) => [criterion.key, 8])) };
function fixture(found: EvaluationPlacement | null = placement) {
  let current: EvaluationRecord | null = null;
  const store: EvaluationStore = {
    getPlacement: async () => found,
    getEvaluation: async () => current,
    writeEvaluation: async (_placement, _type, expected, data) => {
      if ((current?.revision ?? null) !== expected) return false;
      current = { ...data, id: "evaluation", placementId: "placement", revision: (current?.revision ?? -1) + 1 };
      return true;
    },
  };
  return { store, read: () => current };
}
test("the final work form lists ten job-related conduct criteria including workplace dress", () => {
  assert.equal(WORK_CONDUCT_CRITERIA.length, 10);
  assert.ok(WORK_CONDUCT_CRITERIA.some((criterion) => criterion.key === "workplaceDress"));
  assert.equal(new Set(WORK_CONDUCT_CRITERIA.map((criterion) => criterion.key)).size, 10);
  assert.equal(SCHOOL_SUPERVISION_CRITERIA.length, 5);
});
test("the assigned work supervisor can submit a detailed final evaluation after eight signed weeks", async () => {
  const f = fixture();
  assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", { ...workInput, totalScore: 999, submittedById: "forged" }, f.store, new Date("2026-12-01"))).success);
  assert.equal(f.read()?.totalScore, 40);
  assert.equal(f.read()?.submittedById, workActor.id);
  assert.equal(f.read()?.assessorEmail, workActor.email);
  assert.equal(f.read()?.rubricScores.workplaceDress, 4);
});
test("the final conduct evaluation requires every signed week and every valid rating", async () => {
  for (const logbookEntries of [placement.logbookEntries.slice(0, 7), placement.logbookEntries.map((week, index) => index === 3 ? { ...week, signedAt: null } : week)]) {
    assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", workInput, fixture({ ...placement, logbookEntries }).store)).error);
  }
  for (const rubricScores of [{}, { ...workInput.rubricScores, workplaceDress: 6 }, { ...workInput.rubricScores, punctuality: 0 }, { ...workInput.rubricScores, attendance: "" }]) {
    assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", { ...workInput, rubricScores }, fixture().store)).error);
  }
});
test("school supervision saves observations, comments, visit date and computed grading", async () => {
  const f = fixture({ ...placement, logbookEntries: [] });
  assert.ok((await submitAttachmentEvaluation(schoolActor, "ACADEMIC", schoolInput, f.store, new Date("2026-12-01"))).success);
  assert.equal(f.read()?.observations, schoolInput.observations);
  assert.equal(f.read()?.comments, schoolInput.comments);
  assert.equal(f.read()?.totalScore, 40);
  assert.equal(f.read()?.assessorEmail, schoolActor.email);
  assert.equal(f.read()?.assessedOn?.toISOString().slice(0, 10), "2026-11-20");
});
test("school observations and an actual supervision date are required", async () => {
  for (const overrides of [{ observations: "" }, { comments: "" }, { assessedOn: "2026-02-31" }, { assessedOn: "2027-01-01" }, { assessedOn: "2026-01-01" }]) {
    assert.ok((await submitAttachmentEvaluation(schoolActor, "ACADEMIC", { ...schoolInput, ...overrides }, fixture().store, new Date("2026-12-01"))).error);
  }
});
test("only the assigned assessor from the correct organization can write either report", async () => {
  for (const actor of [{ ...workActor, id: "other-staff" }, { ...workActor, companyId: "other-company" }, schoolActor, { ...workActor, role: "STUDENT" }]) {
    assert.ok((await submitAttachmentEvaluation(actor, "INDUSTRY", workInput, fixture().store)).error);
  }
  assert.ok((await submitAttachmentEvaluation({ ...schoolActor, id: "other-assessor" }, "ACADEMIC", schoolInput, fixture().store)).error);
  assert.ok((await submitAttachmentEvaluation({ ...schoolActor, institutionId: "other-school" }, "ACADEMIC", schoolInput, fixture().store)).error);
});
test("the attachment-specific supervision forms reject internship placements", async () => {
  for (const [actor, type, input] of [[workActor, "INDUSTRY", workInput], [schoolActor, "ACADEMIC", schoolInput]] as const) {
    assert.ok((await submitAttachmentEvaluation(actor, type, input, fixture({ ...placement, posting: { type: "INTERNSHIP" } }).store)).error);
  }
});
test("stale report revisions cannot overwrite a more recent evaluation", async () => {
  const f = fixture();
  assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", workInput, f.store)).success);
  assert.ok((await submitAttachmentEvaluation(workActor, "INDUSTRY", { ...workInput, revision: 9 }, f.store)).error);
  assert.equal(f.read()?.revision, 0);
});
