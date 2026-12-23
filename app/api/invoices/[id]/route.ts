import { getDb } from "@/lib/db";
import { handler, ok, readJson, requireUserId, HttpError } from "@/lib/server/http";
import {
  cleanItems,
  invoiceInputSchema,
  ownedInvoiceWhere,
  serializeInvoice,
  toDate,
  type CleanItem,
} from "@/lib/server/invoices";
import { computeTotals, round2 } from "@/lib/utils/invoice-math";

type Params = { id: string };

async function findOwned(ownerId: string, id: string) {
  const invoice = await getDb().invoice.findFirst({
    where: ownedInvoiceWhere(ownerId, id),
    include: { items: true },
  });
  if (!invoice) throw new HttpError(404, "Invoice not found");
  return invoice;
}

// GET /api/invoices/:id  (id = database id or the user's invoice number)
export const GET = handler<Params>(async (_request, { params }) => {
  const ownerId = await requireUserId();
  const { id } = await params;
  return ok(serializeInvoice(await findOwned(ownerId, id)));
});

// PUT /api/invoices/:id  (partial update; omitted fields keep their value)
export const PUT = handler<Params>(async (request, { params }) => {
  const ownerId = await requireUserId();
  const { id } = await params;
  const input = invoiceInputSchema.parse((await readJson(request)) ?? {});
  const existing = await findOwned(ownerId, id);
  const db = getDb();

  const newNumber = input.invoiceNumber || existing.invoiceNumber;
  if (newNumber !== existing.invoiceNumber) {
    const clash = await db.invoice.findUnique({
      where: { ownerId_invoiceNumber: { ownerId, invoiceNumber: newNumber } },
      select: { id: true },
    });
    if (clash) throw new HttpError(409, "Invoice number already exists");
  }

  const items: CleanItem[] =
    input.items !== undefined
      ? cleanItems(input.items)
      : [...existing.items]
          .sort((a, b) => a.position - b.position)
          .map((it, position) => ({
            position,
            description: it.description,
            qty: Number(it.qty),
            unitPrice: Number(it.unitPrice),
          }));
  if (items.length === 0) {
    throw new HttpError(400, "At least one invoice item with a description is required.");
  }

  const taxPercent = round2(input.taxPercent ?? Number(existing.taxPercent));
  const totals = computeTotals(items, taxPercent);

  const data = {
    invoiceNumber: newNumber,
    issueDate: input.issueDate ? (toDate(input.issueDate) ?? existing.issueDate) : existing.issueDate,
    dueDate: input.dueDate !== undefined ? toDate(input.dueDate) : existing.dueDate,
    status: input.status ?? existing.status,
    currency: input.currency ?? existing.currency,
    fromBusinessName: input.fromBusinessName ?? existing.fromBusinessName,
    fromEmail: input.fromEmail ?? existing.fromEmail,
    fromAddress: input.fromAddress ?? existing.fromAddress,
    fromPhone: input.fromPhone ?? existing.fromPhone,
    fromTaxId: input.fromTaxId ?? existing.fromTaxId,
    clientName: input.client ? input.client.name : existing.clientName,
    clientEmail: input.client ? input.client.email : existing.clientEmail,
    clientAddress: input.client ? input.client.address : existing.clientAddress,
    clientPhone: input.client ? input.client.phone : existing.clientPhone,
    taxPercent,
    ...totals,
    logoDataUrl: input.logoDataUrl !== undefined ? input.logoDataUrl : existing.logoDataUrl,
    stampDataUrl: input.stampDataUrl !== undefined ? input.stampDataUrl : existing.stampDataUrl,
    signatureDataUrl: input.signatureDataUrl !== undefined ? input.signatureDataUrl : existing.signatureDataUrl,
    signatureName: input.signatureName ?? existing.signatureName,
    signatureTitle: input.signatureTitle ?? existing.signatureTitle,
    notes: input.notes ?? existing.notes,
  };

  const updated = await db.$transaction(async (tx) => {
    await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });
    return tx.invoice.update({
      where: { id: existing.id },
      data: { ...data, items: { create: items } },
      include: { items: true },
    });
  });
  return ok(serializeInvoice(updated));
});

// DELETE /api/invoices/:id
export const DELETE = handler<Params>(async (_request, { params }) => {
  const ownerId = await requireUserId();
  const { id } = await params;
  const existing = await findOwned(ownerId, id);
  await getDb().invoice.delete({ where: { id: existing.id } });
  return ok({ id: existing.id });
});
