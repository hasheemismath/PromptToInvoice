import type { Metadata } from "next";
import { InvoiceEditor } from "@/components/invoices/editor/invoice-editor";

export const metadata: Metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: PageProps<"/app/invoices/new">) {
  const { source } = await searchParams;
  return <InvoiceEditor source={source === "ai" ? "ai" : undefined} />;
}
