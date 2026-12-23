export const INVOICE_STATUSES = ["draft", "unpaid", "paid", "overdue"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const CURRENCIES = ["USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
  paid: "Paid",
  overdue: "Overdue",
};

export const CURRENCY_LABELS: Record<Currency, string> = {
  USD: "US Dollar ($)",
  EUR: "Euro (€)",
};

/** Image uploads: raster only (SVG can carry scripts). */
export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const MAX_IMAGE_BYTES = 1024 * 1024;

export const MAX_PROMPT_CHARS = 4000;

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === "string" && (INVOICE_STATUSES as readonly string[]).includes(value);
}

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}
