import test from "node:test";
import assert from "node:assert/strict";
import { isSessionCurrent, isSessionIdentityValid, SESSION_MAX_AGE_SECONDS, safeRedirectPath } from "../src/lib/session-security";
import { loginSchema } from "../src/lib/validation/auth";

const now = Date.parse("2026-12-01T12:00:00Z");
const user = { id: "user-1", role: "STUDENT", sessionVersion: 2 };
const token = { id: "user-1", role: "STUDENT", sessionVersion: 2, signedInAt: now - 1000 };

test("middleware recognizes valid signed identity claims for each supported role", () => {
  for (const role of ["STUDENT", "INSTITUTION", "COMPANY"]) {
    assert.equal(isSessionIdentityValid({ ...token, role }, now), true);
  }
});

test("middleware rejects incomplete identities, unknown roles and invalid session versions", () => {
  for (const identity of [{ ...token, id: "" }, { ...token, id: undefined }, { ...token, role: "ADMIN" }, { ...token, sessionVersion: -1 }, { ...token, sessionVersion: 1.5 }, { ...token, sessionVersion: "2" }]) {
    assert.equal(isSessionIdentityValid(identity, now), false);
  }
});

test("middleware rejects expired, future and missing absolute sign-in timestamps", () => {
  for (const signedInAt of [now - SESSION_MAX_AGE_SECONDS * 1000, now + 1, undefined, NaN]) {
    assert.equal(isSessionIdentityValid({ ...token, signedInAt }, now), false);
  }
});

test("only a current session for the same existing account and role is accepted", () => {
  assert.equal(isSessionCurrent(token, user, now), true);
  for (const account of [null, { ...user, id: "another-user" }, { ...user, role: "COMPANY" }, { ...user, sessionVersion: 3 }]) {
    assert.equal(isSessionCurrent(token, account, now), false);
  }
  assert.equal(isSessionCurrent({ ...token, sessionVersion: undefined }, user, now), false);
});

test("sessions have an absolute lifetime and cannot be extended with a client update", () => {
  assert.equal(isSessionCurrent({ ...token, signedInAt: now - SESSION_MAX_AGE_SECONDS * 1000 }, user, now), false);
  assert.equal(isSessionCurrent({ ...token, signedInAt: now + 1000 }, user, now), false);
  assert.equal(isSessionCurrent({ ...token, signedInAt: undefined }, user, now), false);
});

test("login return paths reject external URLs, backslashes, encoded separators and controls", () => {
  for (const path of ["https://example.com", "//example.com", "/\\example.com", "/%5cexample.com", "/%2fexample.com", "/%255cexample.com", "/student\r\nLocation:https://example.com", " /student", "javascript:alert(1)"]) {
    assert.equal(safeRedirectPath(path), undefined, path);
  }
  assert.equal(safeRedirectPath("/student/applications?filter=accepted"), "/student/applications?filter=accepted");
});

test("login rejects excessive password input while retaining existing short-password accounts", () => {
  assert.equal(loginSchema.safeParse({ email: "person@example.com", password: "a".repeat(1025) }).success, false);
  assert.equal(loginSchema.safeParse({ email: "person@example.com", password: "Passuni" }).success, true);
});
