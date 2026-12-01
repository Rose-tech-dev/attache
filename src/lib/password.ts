import { hash, verify } from "@node-rs/argon2";
import { randomBytes } from "node:crypto";

// OWASP-recommended baseline for Argon2id interactive login.
const ARGON2_OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return verify(passwordHash, password, ARGON2_OPTIONS);
}

let dummyHash: Promise<string> | undefined;
export async function verifySignInPassword(passwordHash: string | null, password: string): Promise<boolean> {
  const candidateHash = passwordHash ?? await (dummyHash ??= hashPassword(randomBytes(32).toString("hex")));
  try {
    const valid = await verifyPassword(candidateHash, password);
    return passwordHash !== null && valid;
  } catch { return false; }
}
