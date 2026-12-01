import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/constants";

// Local development uses disk; deployed uploads use a private durable store.
export interface UploadResult {
  key: string;
}

export class UploadError extends Error {}

export interface UploadBackend {
  write(key: string, buffer: Buffer): Promise<void>;
  read(key: string): Promise<Buffer | null>;
  remove(key: string): Promise<void>;
}

async function getUploadBackend(): Promise<UploadBackend> {
  if (process.env.UPLOAD_STORAGE === "netlify") {
    const { getStore } = await import("@netlify/blobs");
    const store = getStore({ name: "private-cv-uploads", consistency: "strong" });
    return {
      write: async (key, buffer) => { await store.set(key, new Uint8Array(buffer).buffer); },
      read: async (key) => { const content = await store.get(key, { type: "arrayBuffer" }); return content === null ? null : Buffer.from(content); },
      remove: async (key) => { await store.delete(key); },
    };
  }
  return {
    write: async (key, buffer) => {
      const target = resolveUploadPath(key);
      if (!target) throw new UploadError("Invalid upload key.");
      await mkdir(path.dirname(/* turbopackIgnore: true */ target), { recursive: true });
      await writeFile(/* turbopackIgnore: true */ target, buffer, { flag: "wx", mode: 0o600 });
    },
    read: async (key) => {
      const target = resolveUploadPath(key);
      if (!target) return null;
      try { return await readFile(/* turbopackIgnore: true */ target); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
    },
    remove: async (key) => { const target = resolveUploadPath(key); if (target) await unlink(/* turbopackIgnore: true */ target); },
  };
}

// turbopackIgnore: this is a runtime disk path, not a module specifier —
// without the hint, Turbopack's file tracer conservatively includes the
// entire project in routes that import this module.
const UPLOAD_ROOT = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  process.env.UPLOAD_DIR ?? "./uploads"
);

const MAGIC_BYTES: { mimeType: string; extension: string; check: (buf: Buffer) => boolean }[] = [
  { mimeType: "application/pdf", extension: "pdf", check: (b) => b.subarray(0, 4).toString("hex") === "25504446" },
  { mimeType: "image/jpeg", extension: "jpg", check: (b) => b.subarray(0, 3).toString("hex") === "ffd8ff" },
  { mimeType: "image/png", extension: "png", check: (b) => b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" },
];

/**
 * Determines the real file type by inspecting content (magic bytes), never
 * by trusting the client-supplied filename or Content-Type/MIME header.
 */
function sniffFileType(buffer: Buffer) {
  return MAGIC_BYTES.find((entry) => entry.check(buffer)) ?? null;
}

function sanitizeFolder(folder: string) {
  if (!/^[a-z][a-z0-9_-]{0,63}$/i.test(folder)) throw new UploadError("Invalid upload folder.");
  return folder;
}

/** Rejects any key that could escape the upload root (path traversal). */
export function sanitizeKey(key: string): string | null {
  // Keys are URL paths, even on Windows. Never normalize an attacker-supplied
  // alias into a different resource or accept Windows drive/ADS syntax.
  if (key.length > 256 || !/^[a-z][a-z0-9_-]{0,63}\/[a-z0-9][a-z0-9_-]{0,127}\.(pdf|jpe?g|png)$/i.test(key)) return null;
  return key;
}

export async function saveUpload(params: { buffer: Buffer; folder: string }, backend?: UploadBackend): Promise<UploadResult> {
  const { buffer, folder } = params;

  if (buffer.byteLength === 0) {
    throw new UploadError("File is empty");
  }
  if (buffer.byteLength > MAX_UPLOAD_SIZE_BYTES) {
    throw new UploadError(
      `File exceeds the maximum allowed size of ${Math.round(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024))}MB`
    );
  }

  const detected = sniffFileType(buffer);
  if (!detected) {
    throw new UploadError("Unsupported file type. Only PDF, JPEG, and PNG files are accepted.");
  }

  const safeFolder = sanitizeFolder(folder);

  // Server-generated filename — the client's original filename is never
  // used for the path, avoiding traversal/collision/overwrite issues.
  const filename = `${randomUUID()}.${detected.extension}`;
  const key = `${safeFolder}/${filename}`;
  await (backend ?? await getUploadBackend()).write(key, buffer);
  return { key };
}

export async function deleteUpload(key: string, backend?: UploadBackend): Promise<void> {
  const safeKey = sanitizeKey(key);
  if (!safeKey) return;
  await (backend ?? await getUploadBackend()).remove(safeKey).catch(() => {});
}

export async function readUpload(key: string, backend?: UploadBackend): Promise<Buffer | null> {
  const safeKey = sanitizeKey(key);
  if (!safeKey) return null;
  return (backend ?? await getUploadBackend()).read(safeKey);
}

export function resolveUploadPath(key: string): string | null {
  const safeKey = sanitizeKey(key);
  if (!safeKey) return null;
  return path.join(/* turbopackIgnore: true */ UPLOAD_ROOT, safeKey);
}

export function extensionToContentType(key: string): string {
  const ext = path.extname(key).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  return "application/octet-stream";
}
