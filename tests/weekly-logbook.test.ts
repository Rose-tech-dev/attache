import test from "node:test";
import assert from "node:assert/strict";
import { getWeekDates, getCurrentLogbookWeek, parseDailyWeek, isWeekEditable, canSignWeek, signWeeklyRecord, saveDailyRecord, type WeeklyRecord, type LogbookStore } from "../src/lib/weekly-logbook";

const placement = { id: "placement", studentId: "student-profile", companyId: "company", institutionId: "school", industrySupervisorId: "work-supervisor", posting: { type: "ATTACHMENT" }, status: "ACTIVE", startDate: new Date("2026-11-04T09:00:00Z") };
const student = { id: "student-user", role: "STUDENT", email: "student@example.test", studentId: "student-profile" };
const supervisor = { id: "work-supervisor", role: "COMPANY", email: "supervisor@example.test", companyId: "company" };
const validDays = ["monday", "tuesday", "wednesday", "thursday", "friday"].map((day) => ({ day, activities: "Worked on a practical project.", learning: "Learned to collaborate.", hours: 8 }));
const validInput = { placementId: "placement", weekNumber: 1, revision: 0, mode: "submit", days: validDays };
const base: WeeklyRecord = { id: "week", placementId: "placement", weekNumber: 1, revision: 0, dailyEntries: validDays, activities: "A week of practical work.", hours: 40, approvalStatus: "PENDING", isSubmitted: true, signedAt: null };
function fixture(record: WeeklyRecord | null = { ...base }) {
  let current = record ? structuredClone(record) : null;
  const store: LogbookStore = {
    getPlacement: async () => placement,
    getWeek: async () => current,
    getRecord: async () => current ? { record: current, placement } : null,
    saveWeek: async (_placement, _week, expected, data) => {
      if ((current?.revision ?? null) !== expected) return false;
      current = { ...(current ?? base), ...data, revision: (current?.revision ?? -1) + 1 };
      return true;
    },
    reviewWeek: async (_id, expected, data) => {
      if (!current || current.revision !== expected) return false;
      current = { ...current, ...data, revision: expected + 1 };
      return true;
    },
  };
  return { store, read: () => current };
}
const signature = { entryId: "week", revision: 0, decision: "sign", signatureName: "Example Supervisor", consent: true, behaviourRating: 4, behaviourComment: "Works well with the team.", supervisorComment: "Reviewed the daily work and discussed progress with the student.", signatureImage: "" };

test("each logbook week has exactly Monday through Friday dates in Nairobi", () => {
  assert.deepEqual(getWeekDates(placement.startDate, 1).map((day) => day.date), ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"]);
  assert.equal(getWeekDates(placement.startDate, 8)[4].date, "2026-12-25");
  assert.equal(getWeekDates(new Date("2026-11-01T22:00:00Z"), 1)[0].date, "2026-11-02");
});

test("the current logbook week advances on Monday in Nairobi, including partial first weeks", () => {
  assert.equal(getCurrentLogbookWeek(placement.startDate, new Date("2026-11-09T09:00:00Z")), 2);
  assert.equal(getCurrentLogbookWeek(placement.startDate, new Date("2026-11-08T21:30:00Z")), 2);
  assert.equal(getCurrentLogbookWeek(placement.startDate, new Date("2026-10-20T09:00:00Z")), 1);
  assert.equal(getCurrentLogbookWeek(placement.startDate, new Date("2027-04-20T09:00:00Z")), 8);
});

test("drafts accept partial days; submitting requires all five daily records and realistic hours", () => {
  assert.equal(parseDailyWeek({ ...validInput, mode: "draft", days: validDays.map((day) => ({ ...day, activities: "", learning: "", hours: 0 })) }).success, true);
  assert.equal(parseDailyWeek({ ...validInput, days: validDays.slice(0, 4) }).success, false);
  assert.equal(parseDailyWeek({ ...validInput, days: validDays.map((day, index) => index === 2 ? { ...day, activities: "" } : day) }).success, false);
  assert.equal(parseDailyWeek({ ...validInput, days: validDays.map((day, index) => index === 0 ? { ...day, hours: 25 } : day) }).success, false);
  assert.equal(parseDailyWeek({ ...validInput, weekNumber: 9 }).success, false);
  assert.equal(parseDailyWeek({ ...validInput, days: validDays.map((day) => ({ ...day, day: "monday" })) }).success, false);
});

test("only the owning student can write and submitted or signed weeks are protected", async () => {
  const draft = fixture(null);
  assert.ok((await saveDailyRecord(student, validInput, draft.store)).success);
  assert.equal(draft.read()?.hours, 40);
  assert.equal(draft.read()?.isSubmitted, true);
  const outside = await saveDailyRecord({ ...student, studentId: "another-student" }, validInput, fixture(null).store);
  assert.ok(outside.error);
  assert.ok((await saveDailyRecord(student, validInput, fixture(base).store)).error);
  assert.equal(isWeekEditable({ ...base, dailyEntries: null, approvalStatus: "APPROVED" }), true);
  assert.equal(isWeekEditable({ ...base, signedAt: new Date() }), false);
});

test("a stale edit cannot overwrite a newer daily draft", async () => {
  const f = fixture({ ...base, isSubmitted: false, revision: 2 });
  const result = await saveDailyRecord(student, { ...validInput, revision: 1 }, f.store);
  assert.ok(result.error);
  assert.equal(f.read()?.revision, 2);
});

test("weekly signatures require the assigned employer supervisor, consent, rating and five days", async () => {
  assert.equal(canSignWeek(supervisor, placement), true);
  assert.equal(canSignWeek({ ...supervisor, id: "other-staff" }, placement), false);
  assert.equal(canSignWeek({ ...supervisor, role: "INSTITUTION" }, placement), false);
  assert.equal(canSignWeek({ ...supervisor, companyId: "another-company" }, placement), false);
  for (const input of [{ ...signature, consent: false }, { ...signature, signatureName: "" }, { ...signature, behaviourRating: 0 }, { ...signature, signatureImage: "https://example.test/image.png" }]) {
    assert.ok((await signWeeklyRecord(supervisor, input, fixture().store)).error);
  }
  assert.ok((await signWeeklyRecord(supervisor, signature, fixture({ ...base, dailyEntries: null }).store)).error);
  assert.ok((await signWeeklyRecord(supervisor, signature, fixture({ ...base, isSubmitted: false }).store)).error);
  assert.ok((await signWeeklyRecord({ ...supervisor, id: "other-staff" }, signature, fixture().store)).error);
});

test("one valid signature stores the authenticated identity, timestamp, rating and content fingerprint", async () => {
  const f = fixture();
  const signedAt = new Date("2026-12-01T10:00:00Z");
  assert.ok((await signWeeklyRecord(supervisor, signature, f.store, signedAt)).success);
  const signed = f.read()!;
  assert.equal(signed.signatureUserId, supervisor.id);
  assert.equal(signed.signatureEmail, supervisor.email);
  assert.equal(signed.signatureName, signature.signatureName);
  assert.deepEqual(signed.signedAt, signedAt);
  assert.equal(signed.behaviourRating, 4);
  assert.equal(signed.approvalStatus, "APPROVED");
  assert.match(signed.contentHash ?? "", /^[a-f0-9]{64}$/);
  assert.ok((await signWeeklyRecord(supervisor, { ...signature, revision: 1 }, f.store)).error);
  assert.ok((await saveDailyRecord(student, { ...validInput, revision: 1 }, f.store)).error);
});

test("returning a week requires feedback and allows the student to revise it", async () => {
  const f = fixture();
  const returned = await signWeeklyRecord(supervisor, { entryId: "week", revision: 0, decision: "return", supervisorComment: "Please add more detail for Tuesday." }, f.store);
  assert.ok(returned.success);
  assert.equal(f.read()?.approvalStatus, "REJECTED");
  assert.equal(f.read()?.isSubmitted, false);
  assert.equal(isWeekEditable(f.read()!), true);
  const saved = await saveDailyRecord(student, { ...validInput, revision: 1 }, f.store);
  assert.ok(saved.success);
  assert.equal(f.read()?.approvalStatus, "PENDING");
});

test("a submitted record with empty daily work cannot be signed", async () => {
  const f = fixture({ ...base, dailyEntries: validDays.map((day, index) => index === 3 ? { ...day, activities: "" } : day) });
  assert.ok((await signWeeklyRecord(supervisor, signature, f.store)).error);
  assert.equal(f.read()?.signedAt, null);
});

test("a student cannot save without a school-confirmed active placement", async () => {
  for (const found of [null, { ...placement, status: "COMPLETED" }, { ...placement, status: "TERMINATED" }]) {
    const f = fixture(null);
    let writes = 0;
    const result = await saveDailyRecord(student, validInput, { ...f.store, getPlacement: async () => found, saveWeek: async () => { writes++; return true; } });
    assert.ok(result.error);
    assert.equal(writes, 0);
  }
});

test("internships cannot create logbook records or receive logbook signatures", async () => {
  const internship = { ...placement, posting: { type: "INTERNSHIP" } };
  const f = fixture(null);
  const saved = await saveDailyRecord(student, validInput, { ...f.store, getPlacement: async () => internship });
  assert.ok(saved.error);
  assert.equal(canSignWeek(supervisor, internship), false);
  const signed = await signWeeklyRecord(supervisor, signature, { ...fixture().store, getRecord: async () => ({ record: base, placement: internship }) });
  assert.ok(signed.error);
});
test("a weekly supervisor comment is required before the week can be signed", async () => {
  const result = await signWeeklyRecord(supervisor, { ...signature, supervisorComment: "" }, fixture().store);
  assert.ok(result.fieldErrors?.supervisorComment);
});
