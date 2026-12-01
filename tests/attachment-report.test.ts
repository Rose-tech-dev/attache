import test from "node:test";
import assert from "node:assert/strict";
import { formatCombinedAssessment } from "../src/lib/attachment-report";
const context = { student: "Example Student", institution: "Example College", company: "Example Company", posting: "Industrial Attachment", duration: "8 weeks", type: "ATTACHMENT" };
test("the assessment download includes school observations, conduct criteria and actual grading", () => {
  const result = formatCombinedAssessment(context, [
    { assessorType: "INDUSTRY", rubricScores: { workplaceDress: 4 }, totalScore: 40, comments: "Professional work.", assessorName: "Work Supervisor", assessorEmail: "work@example.test", submittedAt: new Date("2026-12-01") },
    { assessorType: "ACADEMIC", rubricScores: { courseKnowledge: 8 }, totalScore: 40, observations: "Observed the student applying course knowledge.", comments: "Good learning progress.", assessorName: "School Assessor", assessorEmail: "school@example.test", assessedOn: new Date("2026-11-20"), submittedAt: new Date("2026-12-01") },
  ]);
  assert.match(result, /Workplace dressing and PPE: 4 \/ 5/);
  assert.match(result, /Observed the student applying course knowledge/);
  assert.match(result, /School Assessor/);
  assert.match(result, /COMBINED TOTAL: 80 \/ 100/);
});
test("a missing assessment stays pending instead of counting as a zero grade", () => {
  const result = formatCombinedAssessment(context, [{ assessorType: "ACADEMIC", rubricScores: {}, totalScore: 40, comments: "School report." }]);
  assert.match(result, /COMBINED TOTAL: Pending both assessments/);
  assert.doesNotMatch(result, /COMBINED TOTAL: 40 \/ 100/);
});
test("earlier assessment records can be downloaded without being relabelled as new conduct grades", () => {
  const result = formatCombinedAssessment(context, [], [{ assessorType: "INDUSTRY", rubricScores: { punctuality: 8 }, totalScore: 38, comments: "Earlier record." }]);
  assert.match(result, /Earlier general assessment/);
  assert.match(result, /Punctuality & attendance: 8 \/ 10/);
  assert.match(result, /Earlier record/);
});
