"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { PageSpinner } from "@/components/ui/spinner";
import { InvoiceForm } from "@/components/invoices/editor/invoice-form";
import { getBusinessProfile } from "@/lib/api/business-profile";
import { errorMessage } from "@/lib/api/client";
import { getInvoice } from "@/lib/api/invoices";
import { emptyDraft, invoiceToDraft } from "@/lib/invoices/defaults";
import { peekPendingDraft } from "@/lib/invoices/draft-handoff";
import { useQuery } from "@/lib/hooks/use-query";
import type { InvoiceDraft } from "@/types/invoice";

interface InvoiceEditorProps {
  /** Edit an existing invoice; omit to create a new one. */
  invoiceId?: string;
  /** "ai" when arriving from the AI modal with a pending draft. */
  source?: "ai";
}

async function loadInitialDraft(
  invoiceId: string | undefined,
  source: "ai" | undefined
): Promise<{ draft: InvoiceDraft; fromAi: boolean }> {
  if (invoiceId) return { draft: invoiceToDraft(await getInvoice(invoiceId)), fromAi: false };
  // The AI draft lives in memory, so after a reload it's gone and we start blank.
  const pending = source === "ai" ? peekPendingDraft() : null;
  if (pending) return { draft: pending, fromAi: true };
  return { draft: emptyDraft(await getBusinessProfile()), fromAi: false };
}

/** Loads the starting data, then mounts the form with it. */
export function InvoiceEditor({ invoiceId, source }: InvoiceEditorProps) {
  const key = invoiceId ? `editor:${invoiceId}` : `editor:new:${source ?? "blank"}`;
  const { data, error, isLoading, reload } = useQuery(key, () => loadInitialDraft(invoiceId, source));

  if (isLoading) return <PageSpinner label={invoiceId ? "Loading invoice…" : "Preparing invoice…"} />;
  if (error || !data) {
    return (
      <Alert
        tone="danger"
        title={invoiceId ? "Couldn't load this invoice" : "Couldn't prepare a new invoice"}
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={reload}>
              Retry
            </Button>
            <LinkButton size="sm" variant="ghost" href="/app/invoices">
              Back to invoices
            </LinkButton>
          </div>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }

  return <InvoiceForm key={key} initial={data.draft} invoiceId={invoiceId} fromAi={data.fromAi} />;
}
