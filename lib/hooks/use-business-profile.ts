"use client";

import { getBusinessProfile } from "@/lib/api/business-profile";
import { useQuery } from "@/lib/hooks/use-query";

export function useBusinessProfile() {
  return useQuery("business-profile", getBusinessProfile);
}
