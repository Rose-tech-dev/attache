import test from "node:test";
import assert from "node:assert/strict";
import { resolveDatabaseConnection } from "../src/lib/database-connection";

test("local development uses its configured database without contacting the host", () => {
  assert.equal(resolveDatabaseConnection({ DATABASE_URL: "postgres://local-example" }, () => { throw new Error("Unexpected hosted lookup"); }), "postgres://local-example");
});

test("hosted deployment uses the managed connection instead of stale local settings", () => {
  assert.equal(resolveDatabaseConnection({ NETLIFY: "true", DATABASE_URL: "postgres://stale-example" }, () => "postgres://managed-example"), "postgres://managed-example");
});

test("a missing database fails closed except during optional client generation", () => {
  assert.throws(() => resolveDatabaseConnection({}, () => "unused"), /not configured/);
  assert.equal(resolveDatabaseConnection({ NETLIFY: "true" }, () => { throw new Error("Not provisioned yet"); }, true), undefined);
});
