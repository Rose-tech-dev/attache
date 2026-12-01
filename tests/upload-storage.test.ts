import test from "node:test";
import assert from "node:assert/strict";
import { saveUpload, readUpload, deleteUpload } from "../src/lib/storage";

test("a valid upload uses the provided private storage backend rather than local disk", async () => {
  const files = new Map<string, Buffer>();
  const backend = {
    write: async (key: string, content: Buffer) => { files.set(key, content); },
    read: async (key: string) => files.get(key) ?? null,
    remove: async (key: string) => { files.delete(key); },
  };
  const content = Buffer.from("%PDF-1.4\nSynthetic storage check\n%%EOF");
  const { key } = await saveUpload({ buffer: content, folder: "cv" }, backend);
  try {
    assert.match(key, /^cv\/[a-f0-9-]+\.pdf$/);
    assert.equal(files.get(key)?.equals(content), true);
    assert.equal((await readUpload(key, backend))?.equals(content), true);
    await deleteUpload(key, backend);
    assert.equal(await readUpload(key, backend), null);
  } finally { await deleteUpload(key); }
});

test("invalid keys and disguised files never reach the private storage backend", async () => {
  let calls = 0;
  const backend = {
    write: async () => { calls++; },
    read: async () => { calls++; return null; },
    remove: async () => { calls++; },
  };
  assert.equal(await readUpload("cv/../secret.pdf", backend), null);
  await deleteUpload("C:/secret.pdf", backend);
  await assert.rejects(saveUpload({ buffer: Buffer.from("<script>invalid</script>"), folder: "cv" }, backend));
  assert.equal(calls, 0);
});
