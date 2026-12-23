import { apiFetch } from "@/lib/api/client";
import type { BusinessProfile, BusinessProfileInput } from "@/types/business-profile";

/** The signed-in user's profile, or null if they haven't created one yet. */
export function getBusinessProfile(): Promise<BusinessProfile | null> {
  return apiFetch<BusinessProfile | null>("/api/business-profile");
}

export function saveBusinessProfile(input: Partial<BusinessProfileInput>): Promise<BusinessProfile> {
  return apiFetch<BusinessProfile>("/api/business-profile", { method: "PUT", body: { ...input } });
}
