"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileQuestion, Pencil, Printer, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/link-button";
import { PageSpinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { InvoiceDocument } from "@/components/invoices/invoice-document";
import { StatusBadge } from "@/components/invoices/status-badge";
import { ApiError, errorMessage } from "@/lib/api/client";
import { deleteInvoice, updateInvoice } from "@/lib/api/invoices";
import { useInvoice } from "@/lib/hooks/use-invoices";

export function InvoiceDetail({ invoiceId }: { invoiceId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data: invoice, error, isLoading, reload, setData } = useInvoice(invoiceId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState<"paid" | "delete" | null>(null);

  // Name the saved PDF after the invoice when printing.
  useEffect(() => {
    if (!invoice) return;
    const previous = document.title;
    document.title = `${invoice.invoiceNumber}${invoice.client.name ? ` - ${invoice.client.name}` : ""}`;
    return () => {
      document.title = previous;
    };
  }, [invoice]);

  if (isLoading) return <PageSpinner label="Loading invoice…" />;

  if (error instanceof ApiError && error.status === 404) {
    return (
      <EmptyState
        icon={<FileQuestion />}
        title="Invoice not found"
        description="It may have been deleted, or the link is incorrect."
        action={<LinkButton href="/app/invoices">Back to invoices</LinkButton>}
      />
    );
  }
  if (error || !invoice) {
    return (
      <Alert tone="danger" title="Couldn't load this invoice" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
        {errorMessage(error)}
      </Alert>
    );
  }

  async function markPaid() {
    if (!invoice) return;
    setBusy("paid");
    try {
      const updated = await updateInvoice(invoice.id, { status: "paid" });
      setData(() => updated);
      toast.success("Marked as paid", updated.invoiceNumber);
    } catch (err) {
      toast.error("Couldn't update status", errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (!invoice) return;
    setBusy("delete");
    try {
      await deleteInvoice(invoice.id);
      toast.success("Invoice deleted", invoice.invoiceNumber);
      router.push("/app/invoices");
    } catch (err) {
      toast.error("Couldn't delete invoice", errorMessage(err));
      setBusy(null);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <LinkButton href="/app/invoices" variant="ghost" size="icon" aria-label="Back to invoices">
            <ArrowLeft className="size-5" />
          </LinkButton>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{invoice.invoiceNumber}</h1>
              <StatusBadge status={invoice.status} />
            </div>
            <p className="text-sm text-muted-foreground">{invoice.client.name || "No client"}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoice.status !== "paid" && (
            <Button variant="secondary" leftIcon={<CheckCircle2 />} loading={busy === "paid"} disabled={busy !== null} onClick={markPaid}>
              Mark as paid
            </Button>
          )}
          <LinkButton href={`/app/invoices/${invoice.id}/edit`} variant="secondary">
            <Pencil className="size-4" /> Edit
          </LinkButton>
          <Button variant="gradient" leftIcon={<Printer />} onClick={() => window.print()}>
            Print / PDF
          </Button>
          <Button variant="danger-ghost" size="icon" aria-label="Delete invoice" disabled={busy !== null} onClick={() => setConfirmOpen(true)}>
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <InvoiceDocument invoice={invoice} />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete invoice?"
        description={`${invoice.invoiceNumber} will be permanently deleted. This can't be undone.`}
        confirmLabel="Delete"
        loading={busy === "delete"}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
