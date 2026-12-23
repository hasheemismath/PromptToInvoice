import type { BusinessProfile } from "@/types/business-profile";
import type { Invoice, InvoiceDraft, InvoiceItem } from "@/types/invoice";
import { addDays, todayString } from "@/lib/utils/format";

let itemCounter = 0;
export function newItemId(): string {
  itemCounter += 1;
  return `new-${Date.now().toString(36)}-${itemCounter}`;
}

export function emptyItem(): InvoiceItem {
  return { id: newItemId(), description: "", qty: 1, unitPrice: 0 };
}

/** "From" details and branding taken from the saved business profile. */
export function profileDefaults(profile: BusinessProfile | null): Partial<InvoiceDraft> {
  if (!profile) return {};
  return {
    fromBusinessName: profile.businessName,
    fromEmail: profile.email,
    fromAddress: profile.address,
    fromPhone: profile.phone,
    fromTaxId: profile.taxId,
    taxPercent: profile.defaultTaxPercent,
    logoDataUrl: profile.logoUrl,
    stampDataUrl: profile.stampUrl,
    signatureDataUrl: profile.signatureUrl,
    signatureName: profile.signatureOwnerName,
    signatureTitle: profile.signatureOwnerTitle,
  };
}

export function emptyDraft(profile: BusinessProfile | null = null): InvoiceDraft {
  const today = todayString();
  return {
    invoiceNumber: "",
    issueDate: today,
    dueDate: addDays(today, 30),
    status: "draft",
    currency: "USD",
    fromBusinessName: "",
    fromEmail: "",
    fromAddress: "",
    fromPhone: "",
    fromTaxId: "",
    client: { name: "", email: "", address: "", phone: "" },
    items: [emptyItem()],
    taxPercent: 0,
    logoDataUrl: null,
    stampDataUrl: null,
    signatureDataUrl: null,
    signatureName: "",
    signatureTitle: "",
    notes: "",
    ...profileDefaults(profile),
  };
}

/** Strips server-only fields so an invoice can be edited as a draft. */
export function invoiceToDraft(invoice: Invoice): InvoiceDraft {
  const { id: _id, createdAt: _c, updatedAt: _u, subtotal: _s, tax: _t, total: _tot, ...draft } = invoice;
  return { ...draft, items: draft.items.length ? draft.items : [emptyItem()] };
}
