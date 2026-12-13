import test from "node:test";
import assert from "node:assert/strict";
import { resolveDatabaseConnection } from "../src/lib/database-connection";

test("uses the configured local database URL", () => {
  assert.equal(resolveDatabaseConnection({ DATABASE_URL: "postgres://local-example" }), "postgres://local-example");
});

test("a missing database fails closed except during optional client generation", () => {
  assert.throws(() => resolveDatabaseConnection({}), /not configured/);
  assert.equal(resolveDatabaseConnection({}, true), undefined);
});
