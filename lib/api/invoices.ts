import { apiFetch } from "@/lib/api/client";
import type { Invoice, InvoiceDraft, InvoiceFilters } from "@/types/invoice";

type InvoicePayload = Partial<InvoiceDraft>;

function toPayload(draft: InvoicePayload) {
  return draft as Record<string, unknown>;
}

export function listInvoices(filters: InvoiceFilters = {}): Promise<Invoice[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, String(value));
  }
  const qs = params.toString();
  return apiFetch<Invoice[]>(`/api/invoices${qs ? `?${qs}` : ""}`);
}

export function getInvoice(id: string): Promise<Invoice> {
  return apiFetch<Invoice>(`/api/invoices/${encodeURIComponent(id)}`);
}

export function createInvoice(draft: InvoicePayload): Promise<Invoice> {
  return apiFetch<Invoice>("/api/invoices", { method: "POST", body: toPayload(draft) });
}

export function updateInvoice(id: string, draft: InvoicePayload): Promise<Invoice> {
  return apiFetch<Invoice>(`/api/invoices/${encodeURIComponent(id)}`, { method: "PUT", body: toPayload(draft) });
}

export function deleteInvoice(id: string): Promise<{ id: string }> {
  return apiFetch<{ id: string }>(`/api/invoices/${encodeURIComponent(id)}`, { method: "DELETE" });
}
