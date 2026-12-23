import "server-only";
import { HttpError } from "@/lib/server/http";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/constants";

const DATA_URL_RE = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;
const INVALID_TYPE = "Images must be PNG, JPEG, WebP or GIF";
const TOO_LARGE = "Each image must be 1 MB or smaller";

/**
 * Validates an image given as a data: URL.
 * Returns the data URL, or null for empty / non-data values (e.g. temporary blob: URLs).
 */
export function sanitizeImageDataUrl(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s.startsWith("data:")) return null;
  const match = DATA_URL_RE.exec(s);
  if (!match?.[2]) throw new HttpError(400, INVALID_TYPE);
  const bytes = Math.floor((match[2].length * 3) / 4);
  if (bytes > MAX_IMAGE_BYTES) throw new HttpError(413, TOO_LARGE);
  return s;
}

/** Converts an uploaded File (multipart form field) into a validated data: URL. */
export async function fileToDataUrl(file: File): Promise<string | null> {
  if (file.size === 0) return null;
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new HttpError(400, INVALID_TYPE);
  }
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, TOO_LARGE);
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  return `data:${file.type};base64,${base64}`;
}
