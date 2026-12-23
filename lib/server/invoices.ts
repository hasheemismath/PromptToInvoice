import "server-only";
import { z } from "zod";
import type { Invoice as DbInvoice, InvoiceItem as DbInvoiceItem } from "@/lib/generated/prisma";
import { CURRENCIES, INVOICE_STATUSES } from "@/lib/constants";
import { sanitizeImageDataUrl } from "@/lib/server/images";
import { round2 } from "@/lib/utils/invoice-math";
import { todayString } from "@/lib/utils/format";
import type { Invoice } from "@/types/invoice";

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? "" : String(v)), z.string().trim().max(max));

const dateString = z.preprocess(
  (v) => (v === null || v === undefined ? "" : String(v).slice(0, 10)),
  z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must be YYYY-MM-DD")])
);

const nonNegative = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
    z.number().finite().min(0).max(max)
  );

const itemSchema = z.object({
  description: text(500),
  qty: nonNegative(1_000_000),
  unitPrice: nonNegative(1_000_000_000),
});

const clientSchema = z.object({
  name: text(200).optional().default(""),
  email: text(200).optional().default(""),
  address: text(1000).optional().default(""),
  phone: text(50).optional().default(""),
});

const imageSchema = z.unknown().transform((v) => sanitizeImageDataUrl(v));

/** Fields accepted when creating or updating an invoice. Unknown keys are dropped. */
export const invoiceInputSchema = z.object({
  invoiceNumber: text(50).optional(),
  issueDate: dateString.optional(),
  dueDate: dateString.optional(),
  status: z.preprocess((v) => (v ? String(v).toLowerCase() : undefined), z.enum(INVOICE_STATUSES).optional()),
  currency: z.preprocess((v) => (v ? String(v).toUpperCase() : undefined), z.enum(CURRENCIES).optional()),
  fromBusinessName: text(200).optional(),
  fromEmail: text(200).optional(),
  fromAddress: text(1000).optional(),
  fromPhone: text(50).optional(),
  fromTaxId: text(50).optional(),
  client: clientSchema.optional(),
  items: z.array(itemSchema).max(200).optional(),
  taxPercent: nonNegative(100).optional(),
  logoDataUrl: imageSchema.optional(),
  stampDataUrl: imageSchema.optional(),
  signatureDataUrl: imageSchema.optional(),
  signatureName: text(200).optional(),
  signatureTitle: text(200).optional(),
  notes: text(5000).optional(),
});

export type InvoiceInput = z.infer<typeof invoiceInputSchema>;

export interface CleanItem {
  position: number;
  description: string;
  qty: number;
  unitPrice: number;
}

/** Keeps only items with a description; amounts rounded to cents. */
export function cleanItems(items: InvoiceInput["items"] = []): CleanItem[] {
  return items
    .filter((it) => it.description.length > 0)
    .map((it, position) => ({
      position,
      description: it.description,
      qty: round2(it.qty),
      unitPrice: round2(it.unitPrice),
    }));
}

export function toDate(value: string | undefined | null): Date | null {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

export function generateInvoiceNumber(): string {
  const datePart = todayString().replace(/-/g, "");
  const rand = Math.floor(Math.random() * 900000) + 100000;
  return `INV-${datePart}-${rand}`;
}

const dateOut = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

type DbInvoiceWithItems = DbInvoice & { items: DbInvoiceItem[] };

/** Shapes a DB invoice (with items) into the API representation. */
export function serializeInvoice(inv: DbInvoiceWithItems): Invoice {
  return {
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    issueDate: dateOut(inv.issueDate),
    dueDate: dateOut(inv.dueDate),
    status: inv.status,
    currency: inv.currency === "EUR" ? "EUR" : "USD",
    fromBusinessName: inv.fromBusinessName,
    fromEmail: inv.fromEmail,
    fromAddress: inv.fromAddress,
    fromPhone: inv.fromPhone,
    fromTaxId: inv.fromTaxId,
    client: {
      name: inv.clientName,
      email: inv.clientEmail,
      address: inv.clientAddress,
      phone: inv.clientPhone,
    },
    items: [...inv.items]
      .sort((a, b) => a.position - b.position)
      .map((it) => ({
        id: it.id,
        description: it.description,
        qty: Number(it.qty),
        unitPrice: Number(it.unitPrice),
      })),
    taxPercent: Number(inv.taxPercent),
    subtotal: Number(inv.subtotal),
    tax: Number(inv.tax),
    total: Number(inv.total),
    logoDataUrl: inv.logoDataUrl,
    stampDataUrl: inv.stampDataUrl,
    signatureDataUrl: inv.signatureDataUrl,
    signatureName: inv.signatureName,
    signatureTitle: inv.signatureTitle,
    notes: inv.notes,
    createdAt: inv.createdAt.toISOString(),
    updatedAt: inv.updatedAt.toISOString(),
  };
}

/** Lookup by database id or by the user's own invoice number, always scoped to the owner. */
export function ownedInvoiceWhere(ownerId: string, idOrNumber: string) {
  return {
    ownerId,
    OR: [{ id: idOrNumber }, { invoiceNumber: idOrNumber }],
  };
}
