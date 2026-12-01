import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeKey } from "../src/lib/storage";
import { getClientIp } from "../src/lib/rate-limit";

test("upload keys reject traversal, alternate separators, drive paths, and encoded aliases", () => {
  for (const key of ["../secret.pdf", "cv/../secret.pdf", "/cv/file.pdf", "cv\\file.pdf", "C:/secret.pdf", "cv/file.pdf:stream", "cv/%2e%2e/secret.pdf", "cv//file.pdf", "cv/./file.pdf", "cv/file.pdf\u0000"]) {
    assert.equal(sanitizeKey(key), null, key);
  }
});

test("valid upload keys keep their canonical URL form on Windows and Linux", () => {
  assert.equal(sanitizeKey("cv/123e4567-e89b-42d3-a456-426614174000.pdf"), "cv/123e4567-e89b-42d3-a456-426614174000.pdf");
});

test("untrusted forwarding headers cannot rotate the login rate-limit identity", () => {
  const before = process.env.RATE_LIMIT_TRUSTED_IP_HEADER;
  delete process.env.RATE_LIMIT_TRUSTED_IP_HEADER;
  try {
    assert.equal(getClientIp(new Headers({ "x-forwarded-for": "198.51.100.2", "x-real-ip": "198.51.100.3" })), "unattributed");
  } finally {
    if (before === undefined) delete process.env.RATE_LIMIT_TRUSTED_IP_HEADER;
    else process.env.RATE_LIMIT_TRUSTED_IP_HEADER = before;
  }
});

test("an explicitly trusted proxy header must contain a valid single IP address", () => {
  const before = process.env.RATE_LIMIT_TRUSTED_IP_HEADER;
  process.env.RATE_LIMIT_TRUSTED_IP_HEADER = "x-real-ip";
  try {
    assert.equal(getClientIp(new Headers({ "x-real-ip": "198.51.100.4" })), "198.51.100.4");
    assert.equal(getClientIp(new Headers({ "x-real-ip": "198.51.100.4, 198.51.100.5" })), "unattributed");
    assert.equal(getClientIp(new Headers({ "x-forwarded-for": "198.51.100.4" })), "unattributed");
    assert.equal(getClientIp(new Headers({ "x-real-ip": "fake-client" })), "unattributed");
  } finally {
    if (before === undefined) delete process.env.RATE_LIMIT_TRUSTED_IP_HEADER;
    else process.env.RATE_LIMIT_TRUSTED_IP_HEADER = before;
  }
});
