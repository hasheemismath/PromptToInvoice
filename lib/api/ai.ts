import { apiFetch } from "@/lib/api/client";
import type { InvoiceDraft } from "@/types/invoice";

export function generateInvoiceDraft(prompt: string): Promise<InvoiceDraft> {
  return apiFetch<InvoiceDraft>("/api/ai/generate", { method: "POST", body: { prompt } });
}
