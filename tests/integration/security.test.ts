import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../../src/lib/prisma";
import { consumeRateLimit } from "../../src/lib/rate-limit-store";
import { rateLimitKey } from "../../src/lib/rate-limit";
import { createPasswordStore } from "../../src/lib/password-store";
import { hashPassword } from "../../src/lib/password";
import { isSessionCurrent } from "../../src/lib/session-security";

test("Postgres limits are atomic across concurrent callers, stay stored, and reset after expiry", async () => {
  const key = rateLimitKey("qa-security:" + randomUUID());
  try {
    const results = await Promise.all(Array.from({ length: 15 }, () => consumeRateLimit(key, { limit: 5, windowSeconds: 60 })));
    assert.equal(results.filter((result) => result.allowed).length, 5);
    assert.ok(results.filter((result) => !result.allowed).every((result) => result.remaining === 0 && result.retryAfterSeconds > 0));
    assert.equal((await consumeRateLimit(key, { limit: 5, windowSeconds: 60 })).allowed, false);
    await prisma.securityRateLimit.update({ where: { key }, data: { resetAt: new Date(Date.now() - 1000) } });
    const reset = await consumeRateLimit(key, { limit: 5, windowSeconds: 60 });
    assert.equal(reset.allowed, true);
    assert.equal(reset.remaining, 4);
  } finally { await prisma.securityRateLimit.deleteMany({ where: { key } }); }
});

test("password replacement revokes old sessions atomically and rolls back all QA credential changes", async () => {
  const rollback = new Error("ROLLBACK_SECURITY_QA");
  let checked = false;
  try {
    await prisma.$transaction(async (tx) => {
      const account = await tx.user.findFirstOrThrow();
      const token = { id: account.id, role: account.role, sessionVersion: account.sessionVersion, signedInAt: Date.now() };
      const store = createPasswordStore(tx);
      assert.equal(isSessionCurrent(token, account), true);
      const nextHash = await hashPassword("TemporaryQaCredential12");
      assert.equal(await store.replaceHash(account.id, account.passwordHash, nextHash), true);
      const changed = await tx.user.findUniqueOrThrow({ where: { id: account.id } });
      assert.equal(changed.sessionVersion, account.sessionVersion + 1);
      assert.equal(isSessionCurrent(token, changed), false);
      assert.equal(await store.replaceHash(account.id, account.passwordHash, nextHash), false);
      checked = true;
      throw rollback;
    });
    assert.fail("The security QA transaction must roll back.");
  } catch (error) { if (error !== rollback) throw error; assert.equal(checked, true); }
});

test.after(async () => { await prisma.$disconnect(); });
