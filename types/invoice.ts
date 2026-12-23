import type { Currency, InvoiceStatus } from "@/lib/constants";

export type { Currency, InvoiceStatus };

export interface Party {
  name: string;
  email: string;
  address: string;
  phone: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface InvoiceTotals {
  subtotal: number;
  tax: number;
  total: number;
}

/** Fields the user edits. Dates are YYYY-MM-DD strings ("" when unset). */
export interface InvoiceDraft {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  currency: Currency;
  fromBusinessName: string;
  fromEmail: string;
  fromAddress: string;
  fromPhone: string;
  fromTaxId: string;
  client: Party;
  items: InvoiceItem[];
  taxPercent: number;
  logoDataUrl: string | null;
  stampDataUrl: string | null;
  signatureDataUrl: string | null;
  signatureName: string;
  signatureTitle: string;
  notes: string;
}

/** An invoice as returned by the API. */
export interface Invoice extends InvoiceDraft, InvoiceTotals {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceFilters {
  status?: InvoiceStatus;
  search?: string;
  invoiceNumber?: string;
}
