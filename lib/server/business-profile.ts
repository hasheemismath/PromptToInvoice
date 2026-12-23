import "server-only";
import { z } from "zod";
import type { BusinessProfile as DbBusinessProfile } from "@/lib/generated/prisma";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/server/http";
import { sanitizeImageDataUrl } from "@/lib/server/images";
import type { BusinessProfile } from "@/types/business-profile";

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? undefined : String(v)), z.string().trim().max(max).optional());

const image = z
  .unknown()
  .optional()
  .transform((v) => (v === undefined ? undefined : sanitizeImageDataUrl(v)));

/** Partial update: omitted fields keep their stored value; null/"" clears an image. */
export const profileInputSchema = z.object({
  businessName: text(200),
  email: text(200),
  address: text(1000),
  phone: text(50),
  taxId: text(50),
  signatureOwnerName: text(200),
  signatureOwnerTitle: text(200),
  notes: text(5000),
  defaultTaxPercent: z.preprocess(
    (v) => (v === undefined || v === null || v === "" ? undefined : Number(v)),
    z.number().finite().min(0).max(100).optional()
  ),
  logoUrl: image,
  stampUrl: image,
  signatureUrl: image,
});

export function serializeProfile(p: DbBusinessProfile): BusinessProfile {
  return {
    ...p,
    defaultTaxPercent: Number(p.defaultTaxPercent),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function getProfile(ownerId: string) {
  return getDb().businessProfile.findUnique({ where: { ownerId } });
}

export async function upsertProfile(ownerId: string, raw: unknown) {
  const parsed = profileInputSchema.parse(raw ?? {});
  const data = Object.fromEntries(
    Object.entries(parsed).filter(([, v]) => v !== undefined)
  ) as Partial<z.infer<typeof profileInputSchema>>;

  if (data.businessName === "") {
    throw new HttpError(400, "Business name cannot be empty");
  }

  return getDb().businessProfile.upsert({
    where: { ownerId },
    create: { ownerId, ...data },
    update: data,
  });
}
