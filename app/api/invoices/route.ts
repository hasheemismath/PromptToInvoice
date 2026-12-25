import type { Prisma } from "@/lib/generated/prisma";
import { getDb } from "@/lib/db";
import { handler, ok, readJson, requireUserId, HttpError } from "@/lib/server/http";
import {
  cleanItems,
  generateInvoiceNumber,
  invoiceInputSchema,
  serializeInvoice,
  toDate,
} from "@/lib/server/invoices";
import { consumeInvoiceQuota } from "@/lib/server/billing";
import { isInvoiceStatus } from "@/lib/constants";
import { computeTotals, round2 } from "@/lib/utils/invoice-math";
import { todayString } from "@/lib/utils/format";

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
}

// GET /api/invoices?status=&search=&invoiceNumber=
export const GET = handler(async (request) => {
  const ownerId = await requireUserId();
  const params = request.nextUrl.searchParams;

  const where: Prisma.InvoiceWhereInput = { ownerId };
  const status = params.get("status");
  if (isInvoiceStatus(status)) where.status = status;

  const invoiceNumber = params.get("invoiceNumber");
  if (invoiceNumber) where.invoiceNumber = invoiceNumber;

  const search = (params.get("search") ?? "").trim().slice(0, 100);
  if (search) {
    const contains = { contains: search, mode: "insensitive" as const };
    where.OR = [
      { invoiceNumber: contains },
      { clientName: contains },
      { clientEmail: contains },
      { fromEmail: contains },
    ];
  }

  const invoices = await getDb().invoice.findMany({
    where,
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return ok(invoices.map(serializeInvoice));
});

// POST /api/invoices
export const POST = handler(async (request) => {
  const ownerId = await requireUserId();
  const input = invoiceInputSchema.parse(await readJson(request));

  const items = cleanItems(input.items);
  if (items.length === 0) {
    throw new HttpError(400, "At least one invoice item with a description is required.");
  }

  const taxPercent = round2(input.taxPercent ?? 0);
  const totals = computeTotals(items, taxPercent);
  const db = getDb();

  const requestedNumber = input.invoiceNumber || null;
  if (requestedNumber) {
    const exists = await db.invoice.findUnique({
      where: { ownerId_invoiceNumber: { ownerId, invoiceNumber: requestedNumber } },
      select: { id: true },
    });
    if (exists) throw new HttpError(409, "Invoice number already exists");
  }

  const data = {
    ownerId,
    issueDate: toDate(input.issueDate || todayString()) ?? new Date(),
    dueDate: toDate(input.dueDate),
    status: input.status ?? "draft",
    currency: input.currency ?? "USD",
    fromBusinessName: input.fromBusinessName ?? "",
    fromEmail: input.fromEmail ?? "",
    fromAddress: input.fromAddress ?? "",
    fromPhone: input.fromPhone ?? "",
    fromTaxId: input.fromTaxId ?? "",
    clientName: input.client?.name ?? "",
    clientEmail: input.client?.email ?? "",
    clientAddress: input.client?.address ?? "",
    clientPhone: input.client?.phone ?? "",
    taxPercent,
    ...totals,
    logoDataUrl: input.logoDataUrl ?? null,
    stampDataUrl: input.stampDataUrl ?? null,
    signatureDataUrl: input.signatureDataUrl ?? null,
    signatureName: input.signatureName ?? "",
    signatureTitle: input.signatureTitle ?? "",
    notes: input.notes ?? "",
    items: { create: items },
  } satisfies Omit<Prisma.InvoiceUncheckedCreateInput, "invoiceNumber">;

  // Retry with a fresh number if an auto-generated one collides. Each attempt is
  // its own transaction, so the plan quota is only used when the invoice is saved.
  for (let attempt = 0; attempt < 5; attempt++) {
    const invoiceNumber = requestedNumber ?? generateInvoiceNumber();
    try {
      const created = await db.$transaction(async (tx) => {
        await consumeInvoiceQuota(tx, ownerId);
        return tx.invoice.create({
          data: { ...data, invoiceNumber },
          include: { items: true },
        });
      });
      return ok(serializeInvoice(created), 201);
    } catch (err) {
      if (isUniqueViolation(err)) {
        if (requestedNumber) throw new HttpError(409, "Invoice number already exists");
        continue;
      }
      throw err;
    }
  }
  throw new HttpError(500, "Could not allocate a unique invoice number");
});
