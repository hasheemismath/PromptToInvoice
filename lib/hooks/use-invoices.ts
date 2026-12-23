"use client";

import { getInvoice, listInvoices } from "@/lib/api/invoices";
import { useQuery } from "@/lib/hooks/use-query";
import type { InvoiceFilters } from "@/types/invoice";

export function useInvoices(filters: InvoiceFilters = {}) {
  const key = `invoices:${JSON.stringify(filters)}`;
  return useQuery(key, () => listInvoices(filters));
}

export function useInvoice(id: string | null | undefined) {
  return useQuery(id ? `invoice:${id}` : null, () => getInvoice(id as string));
}
