import type { InvoiceTotals } from "@/types/invoice";

export function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/** Totals computed in integer cents to avoid floating-point drift. Shared by client and server. */
export function computeTotals(
  items: ReadonlyArray<{ qty: number; unitPrice: number }>,
  taxPercent = 0
): InvoiceTotals {
  const subtotalCents = items.reduce(
    (sum, it) => sum + Math.round((Number(it.qty) || 0) * (Number(it.unitPrice) || 0) * 100),
    0
  );
  const taxCents = Math.round((subtotalCents * (Number(taxPercent) || 0)) / 100);
  return {
    subtotal: subtotalCents / 100,
    tax: taxCents / 100,
    total: (subtotalCents + taxCents) / 100,
  };
}
