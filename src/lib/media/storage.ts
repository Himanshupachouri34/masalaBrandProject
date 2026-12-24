import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/lib/env";

/**
 * Photos uploaded in admin are saved in UPLOAD_DIR (git-ignored) and served
 * by /api/media/<name>. Only JPEG, PNG and WebP, checked by their first
 * bytes rather than the browser's claimed type.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;
export type ImageExt = keyof typeof TYPES;

const NAME_PATTERN = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export function detectImageType(bytes: Uint8Array): ImageExt | null {
  const at = (i: number) => bytes[i];
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "jpg";
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return "png";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

export function isMediaName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

export function contentTypeFor(name: string): string {
  const ext = name.split(".").pop() as ImageExt;
  return TYPES[ext];
}

function uploadDir(): string {
  // Runtime folder, not a source path: keep the bundler from tracing it.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), getEnv().UPLOAD_DIR);
}

export type SaveResult = { ok: true; url: string } | { ok: false; error: string };

/** Saves an uploaded photo and returns its /api/media URL. */
export async function saveImage(file: File): Promise<SaveResult> {
  if (file.size === 0) return { ok: false, error: "The photo file is empty" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "Photos must be 5 MB or smaller" };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = detectImageType(bytes);
  if (!ext) return { ok: false, error: "Upload a JPEG, PNG or WebP photo" };

  const name = `${randomBytes(16).toString("hex")}.${ext}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ uploadDir(), name), bytes);
  return { ok: true, url: `/api/media/${name}` };
}

/** Reads a saved photo, or null when the name is unknown or not ours. */
export async function readImage(name: string): Promise<Buffer | null> {
  if (!isMediaName(name)) return null;
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ uploadDir(), name));
  } catch {
    return null;
  }
}
