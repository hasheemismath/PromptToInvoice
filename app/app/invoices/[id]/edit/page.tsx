import type { Metadata } from "next";
import { InvoiceEditor } from "@/components/invoices/editor/invoice-editor";

export const metadata: Metadata = { title: "Edit invoice" };

export default async function EditInvoicePage({ params }: PageProps<"/app/invoices/[id]/edit">) {
  const { id } = await params;
  return <InvoiceEditor invoiceId={id} />;
}
