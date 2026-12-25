"use client";

import { getBilling } from "@/lib/api/billing";
import { useQuery } from "@/lib/hooks/use-query";

export function useBilling() {
  return useQuery("billing", getBilling);
}
