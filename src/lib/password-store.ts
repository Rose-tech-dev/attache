import type { prisma } from "./prisma";
import type { PasswordStore } from "./account-settings";

export function createPasswordStore(db: Pick<typeof prisma, "user">): PasswordStore {
  return {
    findHash: async (id) => (await db.user.findUnique({ where: { id }, select: { passwordHash: true } }))?.passwordHash ?? null,
    replaceHash: async (id, passwordHash, next) => (await db.user.updateMany({
      where: { id, passwordHash },
      data: { passwordHash: next, sessionVersion: { increment: 1 } },
    })).count === 1,
  };
}
