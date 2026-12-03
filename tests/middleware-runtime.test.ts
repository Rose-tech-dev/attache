import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("request middleware initializes when native addons are unavailable", () => {
  const result = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    import { createRequire } from "node:module";
    const require = createRequire(import.meta.url);
    require.extensions[".node"] = () => { throw new Error("Native addons are unavailable in middleware"); };
    await import("./src/proxy.ts");
  `], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    env: {
      ...process.env,
      DATABASE_URL: "postgresql://test:test@127.0.0.1:1/middleware_test",
      AUTH_SECRET: "middleware-runtime-test-placeholder-secret",
    },
    encoding: "utf8",
    timeout: 20_000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
});

test("request middleware initializes without database configuration", () => {
  const result = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    delete process.env.DATABASE_URL;
    delete process.env.NETLIFY;
    delete process.env.NETLIFY_DATABASE_URL;
    await import("./src/proxy.ts");
  `], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    env: { ...process.env, AUTH_SECRET: "middleware-runtime-test-placeholder-secret" },
    encoding: "utf8",
    timeout: 20_000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error?.message);
});
