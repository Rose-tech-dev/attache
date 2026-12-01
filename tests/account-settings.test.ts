import test from "node:test";
import assert from "node:assert/strict";
import { changePassword, type PasswordStore } from "../src/lib/account-settings";
import { hashPassword, verifyPassword } from "../src/lib/password";

async function fixture() {
  const original = await hashPassword("OldPassword1");
  let stored = original;
  const store: PasswordStore = {
    findHash: async (id) => id === "actor" ? stored : null,
    replaceHash: async (id, expected, replacement) => {
      if (id !== "actor" || stored !== expected) return false;
      stored = replacement;
      return true;
    },
  };
  return { store, getHash: () => stored, original };
}
const input = { currentPassword: "OldPassword1", newPassword: "BetterPassword2", confirmPassword: "BetterPassword2" };

test("a valid change verifies the current password and stores a fresh Argon2 hash", async () => {
  const f = await fixture();
  const result = await changePassword("actor", input, f.store);
  assert.equal(result.success, true);
  assert.notEqual(f.getHash(), input.newPassword);
  assert.notEqual(f.getHash(), f.original);
  assert.equal(await verifyPassword(f.getHash(), input.newPassword), true);
  assert.equal(await verifyPassword(f.getHash(), input.currentPassword), false);
});

test("wrong current password and missing actor cannot change credentials", async () => {
  const f = await fixture();
  const wrong = await changePassword("actor", { ...input, currentPassword: "WrongPassword1" }, f.store);
  assert.ok(wrong.fieldErrors?.currentPassword);
  assert.equal(f.getHash(), f.original);
  const missing = await changePassword("someone-else", input, f.store);
  assert.ok(missing.error);
  assert.equal(f.getHash(), f.original);
});

test("new password rules and confirmation reject invalid requests without writes", async () => {
  const f = await fixture();
  for (const newPassword of ["short1", "onlyletters", "123456789", "a1".repeat(37)]) {
    const result = await changePassword("actor", { ...input, newPassword, confirmPassword: newPassword }, f.store);
    assert.ok(result.fieldErrors?.newPassword);
  }
  const mismatch = await changePassword("actor", { ...input, confirmPassword: "DoesNotMatch3" }, f.store);
  assert.ok(mismatch.fieldErrors?.confirmPassword);
  const reused = await changePassword("actor", { ...input, newPassword: input.currentPassword, confirmPassword: input.currentPassword }, f.store);
  assert.ok(reused.fieldErrors?.newPassword);
  assert.equal(f.getHash(), f.original);
});

test("a concurrent credential change is never overwritten", async () => {
  const original = await hashPassword(input.currentPassword);
  let writes = 0;
  const result = await changePassword("actor", input, {
    findHash: async () => original,
    replaceHash: async () => { writes++; return false; },
  });
  assert.equal(writes, 1);
  assert.equal(result.success, undefined);
  assert.ok(result.error);
});
