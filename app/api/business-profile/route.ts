import { NextResponse } from "next/server";
import { handler, ok, readJson, requireUserId } from "@/lib/server/http";
import { getProfile, serializeProfile, upsertProfile } from "@/lib/server/business-profile";

// GET /api/business-profile — 200 with the caller's profile, or 204 if none exists yet
export const GET = handler(async () => {
  const ownerId = await requireUserId();
  const profile = await getProfile(ownerId);
  if (!profile) return new NextResponse(null, { status: 204 });
  return ok(serializeProfile(profile));
});

// PUT /api/business-profile — create or update the caller's profile (JSON, images as data: URLs)
export const PUT = handler(async (request) => {
  const ownerId = await requireUserId();
  const saved = await upsertProfile(ownerId, await readJson(request, 5 * 1024 * 1024));
  return ok(serializeProfile(saved));
});
