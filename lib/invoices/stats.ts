import type { Currency } from "@/lib/constants";
import type { Invoice } from "@/types/invoice";
import { formatCurrency } from "@/lib/utils/format";

export type MoneyByCurrency = Partial<Record<Currency, number>>;

export interface InvoiceStats {
  count: number;
  paidCount: number;
  outstandingCount: number;
  overdueCount: number;
  draftCount: number;
  paid: MoneyByCurrency;
  outstanding: MoneyByCurrency;
  overdue: MoneyByCurrency;
}

function add(target: MoneyByCurrency, currency: Currency, amount: number) {
  target[currency] = Math.round(((target[currency] ?? 0) + amount) * 100) / 100;
}

/** Aggregates invoices. Amounts are kept per currency — never summed across currencies. */
export function summarizeInvoices(invoices: readonly Invoice[]): InvoiceStats {
  const stats: InvoiceStats = {
    count: invoices.length,
    paidCount: 0,
    outstandingCount: 0,
    overdueCount: 0,
    draftCount: 0,
    paid: {},
    outstanding: {},
    overdue: {},
  };
  for (const inv of invoices) {
    switch (inv.status) {
      case "paid":
        stats.paidCount++;
        add(stats.paid, inv.currency, inv.total);
        break;
      case "overdue":
        stats.overdueCount++;
        stats.outstandingCount++;
        add(stats.overdue, inv.currency, inv.total);
        add(stats.outstanding, inv.currency, inv.total);
        break;
      case "unpaid":
        stats.outstandingCount++;
        add(stats.outstanding, inv.currency, inv.total);
        break;
      case "draft":
        stats.draftCount++;
        break;
    }
  }
  return stats;
}

/** One formatted amount per currency, or a zero amount in USD when empty. */
export function formatMoneyByCurrency(money: MoneyByCurrency): string[] {
  const entries = (Object.entries(money) as Array<[Currency, number]>).filter(([, v]) => v > 0);
  if (entries.length === 0) return [formatCurrency(0, "USD")];
  return entries.map(([c, v]) => formatCurrency(v, c));
}
