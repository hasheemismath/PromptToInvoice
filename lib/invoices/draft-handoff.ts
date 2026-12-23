import type { InvoiceDraft } from "@/types/invoice";

/**
 * Hands an unsaved draft (e.g. from AI generation) to the editor page.
 * Kept in memory: it survives client-side navigation but not a reload,
 * so nothing sensitive is left behind in browser storage.
 */
let pending: InvoiceDraft | null = null;

export function setPendingDraft(draft: InvoiceDraft): void {
  pending = draft;
}

export function peekPendingDraft(): InvoiceDraft | null {
  return pending;
}

export function clearPendingDraft(): void {
  pending = null;
}
