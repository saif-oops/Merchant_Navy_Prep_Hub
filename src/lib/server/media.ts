import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Binary } from "mongodb";
import { getDb } from "./db";
import { IMAGE_NAME, MAX_IMAGE_BYTES } from "./question-import";

/**
 * Question and solution images. Uploaded images are kept in MongoDB (collection `media`), so they
 * survive on hosts whose disk is read-only or wiped on deploy. Files in content/test-media/<code>/
 * (the demo tests) still work as a fallback.
 */

export const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
};

const extOf = (file: string) => file.slice(file.lastIndexOf(".") + 1).toLowerCase();

/** Does the file content match its extension? Stops renamed or disguised files. */
export function contentMatches(file: string, bytes: Uint8Array): boolean {
  const ext = extOf(file);
  const starts = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  switch (ext) {
    case "png":
      return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "jpg":
    case "jpeg":
      return starts([0xff, 0xd8, 0xff]);
    case "gif":
      return starts([0x47, 0x49, 0x46, 0x38]);
    case "webp":
      return starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8);
    case "svg": {
      // The whole file (images are capped at 2 MB), so a script after the first few KB is still found.
      const text = new TextDecoder().decode(bytes).toLowerCase();
      // Scripts never run (the media route serves SVG with CSP default-src 'none'), but refuse them anyway.
      return text.includes("<svg") && !text.includes("<script") && !/\son\w+\s*=/.test(text);
    }
    default:
      return false;
  }
}

export interface UploadImage {
  name: string;
  bytes: Uint8Array;
}

/** Check uploaded images; returns one message per bad file. */
export function checkImages(files: UploadImage[]): string[] {
  const problems: string[] = [];
  const names = new Set<string>();
  for (const f of files) {
    if (!IMAGE_NAME.test(f.name)) problems.push(`${f.name}: use only letters, numbers, - and _ in image names, ending .png, .jpg, .webp, .gif or .svg.`);
    else if (names.has(f.name)) problems.push(`${f.name} was uploaded twice.`);
    else if (f.bytes.byteLength > MAX_IMAGE_BYTES) problems.push(`${f.name} is larger than 2 MB.`);
    else if (!contentMatches(f.name, f.bytes)) problems.push(`${f.name} is not really a ${extOf(f.name).toUpperCase()} image.`);
    names.add(f.name);
  }
  return problems;
}

/** Names of images already saved for a test. */
export async function storedImageNames(testCode: string): Promise<string[]> {
  const { media } = await getDb();
  const saved = (await media.find({ testCode }, { projection: { file: 1 } }).toArray()).map((m) => m.file);
  // Plus the files shipped in content/test-media/<code>/ (the demo tests), which loadImage also serves.
  const shipped = /^[A-Z0-9-]{3,40}$/.test(testCode)
    ? await readdir(path.join(process.cwd(), "content", "test-media", testCode)).catch(() => [] as string[])
    : [];
  return [...new Set([...saved, ...shipped.filter((f) => IMAGE_NAME.test(f))])];
}

export async function saveImages(testCode: string, files: UploadImage[]): Promise<void> {
  if (!files.length) return;
  const { media } = await getDb();
  const now = new Date();
  await media.bulkWrite(
    files.map((f) => ({
      updateOne: {
        filter: { testCode, file: f.name },
        update: {
          $set: {
            testCode,
            file: f.name,
            contentType: IMAGE_TYPES[extOf(f.name)],
            data: new Binary(f.bytes),
            size: f.bytes.byteLength,
            uploadedAt: now,
          },
        },
        upsert: true,
      },
    })),
  );
}

/** Image bytes from the database, or from content/test-media on disk; null when missing. */
export async function loadImage(testCode: string, file: string): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  if (!IMAGE_NAME.test(file)) return null;
  const { media } = await getDb();
  const doc = await media.findOne({ testCode, file });
  if (doc) return { bytes: new Uint8Array(doc.data.buffer), contentType: doc.contentType };
  try {
    const data = await readFile(path.join(process.cwd(), "content", "test-media", testCode, file));
    return { bytes: new Uint8Array(data), contentType: IMAGE_TYPES[extOf(file)] };
  } catch {
    return null;
  }
}
