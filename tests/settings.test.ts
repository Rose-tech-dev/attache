import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PREFERENCES, parsePreferences, getStartPage } from "../src/lib/preferences";
import { buildAccountExport } from "../src/lib/account-export";
import { getWorkspaceLinks } from "../src/lib/workspace-links";

test("preferences tolerate corrupt cookies and only accept supported choices", () => {
  assert.deepEqual(parsePreferences("broken"), DEFAULT_PREFERENCES);
  assert.deepEqual(parsePreferences("null"), DEFAULT_PREFERENCES);
  assert.deepEqual(parsePreferences(JSON.stringify({ density: "compact", textSize: "large", motion: "reduced", startPage: "logbook", injected: true })), {
    density: "compact", textSize: "large", motion: "reduced", startPage: "logbook",
  });
  assert.deepEqual(parsePreferences(JSON.stringify({ density: "tiny", textSize: {}, motion: false, startPage: "//evil.test" })), DEFAULT_PREFERENCES);
});

test("start pages are restricted to the signed-in role's actual routes", () => {
  assert.equal(getStartPage("STUDENT", "logbook"), "/student/logbook");
  assert.equal(getStartPage("COMPANY", "postings"), "/company/postings");
  assert.equal(getStartPage("INSTITUTION", "students"), "/institution/students");
  for (const unsafe of ["https://evil.test", "//evil.test", "students", "../company/interns", "settings"]) {
    assert.equal(getStartPage("STUDENT", unsafe), "/student/dashboard");
  }
});

test("account export explicitly excludes credentials and unrelated nested records", () => {
  const user = {
    email: "student@example.test", role: "STUDENT", createdAt: new Date("2026-01-01"),
    passwordHash: "never-export-me", apiKey: "secret", company: null, institution: null,
    studentProfile: { fullName: "Example Student", yearOfStudy: 2, county: "Nairobi", skills: ["Research"], bio: null, phone: null,
      institution: { name: "Example College", staff: [{ email: "other@example.test" }] },
      course: { name: "Computer Science" }, user: { passwordHash: "hidden" }, cvFileUrl: "private-upload" },
  };
  const result = buildAccountExport(user, new Date("2026-12-01"));
  assert.equal(result.account.email, user.email);
  assert.equal(result.profile?.fullName, "Example Student");
  const json = JSON.stringify(result);
  for (const secret of ["passwordHash", "never-export-me", "apiKey", "other@example.test", "private-upload"]) assert.ok(!json.includes(secret));
});

test("organization export contains the current organization profile, not its people", () => {
  const result = buildAccountExport({ email: "staff@example.test", role: "COMPANY", createdAt: new Date(),
    studentProfile: null, institution: null,
    company: { name: "Example Company", industry: "Technology", description: "A company", county: "Nairobi",
      contactPersonName: "Example Staff", contactEmail: "staff@example.test", staff: [{ email: "other@example.test" }], students: ["private"], verified: true },
  });
  assert.equal(result.profile?.name, "Example Company");
  assert.ok(!JSON.stringify(result).includes("other@example.test"));
  assert.ok(!JSON.stringify(result).includes("verified"));
});

test("an internship-only student has no logbook navigation or start-page target", () => {
  assert.ok(!getWorkspaceLinks("student", false).some((item) => item.key === "logbook"));
  assert.equal(getStartPage("STUDENT", "logbook", false), "/student/dashboard");
  assert.ok(getWorkspaceLinks("student", true).some((item) => item.key === "logbook"));
});
