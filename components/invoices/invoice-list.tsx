"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, FilePlus2, FileText, Search, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LinkButton } from "@/components/ui/link-button";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { AiInvoiceModal } from "@/components/invoices/ai-invoice-modal";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { deleteInvoice } from "@/lib/api/invoices";
import { errorMessage } from "@/lib/api/client";
import { INVOICE_STATUSES, STATUS_LABELS, isInvoiceStatus, type InvoiceStatus } from "@/lib/constants";
import { useInvoices } from "@/lib/hooks/use-invoices";
import type { Invoice } from "@/types/invoice";

const SORTS = {
  newest: { label: "Newest first", compare: (a: Invoice, b: Invoice) => b.createdAt.localeCompare(a.createdAt) },
  oldest: { label: "Oldest first", compare: (a: Invoice, b: Invoice) => a.createdAt.localeCompare(b.createdAt) },
  "amount-desc": { label: "Amount: high to low", compare: (a: Invoice, b: Invoice) => b.total - a.total },
  "amount-asc": { label: "Amount: low to high", compare: (a: Invoice, b: Invoice) => a.total - b.total },
  due: {
    label: "Due date",
    compare: (a: Invoice, b: Invoice) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"),
  },
} as const;
type SortKey = keyof typeof SORTS;

const PAGE_SIZE = 10;

function matches(inv: Invoice, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return [inv.invoiceNumber, inv.client.name, inv.client.email].some((v) => v.toLowerCase().includes(q));
}

export function InvoiceList() {
  const toast = useToast();
  const { data, error, isLoading, reload, setData } = useInvoices();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "">("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [aiOpen, setAiOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState(false);
  const query = useDeferredValue(search.trim());

  const filtered = useMemo(() => {
    const list = (data ?? []).filter((inv) => (!status || inv.status === status) && matches(inv, query));
    return list.sort(SORTS[sort].compare);
  }, [data, status, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = Boolean(query || status);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteInvoice(toDelete.id);
      setData((list) => list?.filter((inv) => inv.id !== toDelete.id));
      toast.success("Invoice deleted", toDelete.invoiceNumber);
      setToDelete(null);
    } catch (err) {
      toast.error("Couldn't delete invoice", errorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description={data ? `${data.length} invoice${data.length === 1 ? "" : "s"} in total` : "Manage all your invoices."}
        actions={
          <>
            <Button variant="secondary" leftIcon={<Sparkles />} onClick={() => setAiOpen(true)}>
              Create with AI
            </Button>
            <LinkButton href="/app/invoices/new" variant="gradient">
              <FilePlus2 className="size-4" /> New invoice
            </LinkButton>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              aria-label="Search invoices"
              placeholder="Search by number, client or email…"
              leftIcon={<Search />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Select
              aria-label="Filter by status"
              placeholder="All statuses"
              value={status}
              onChange={(e) => {
                setStatus(isInvoiceStatus(e.target.value) ? e.target.value : "");
                setPage(1);
              }}
              options={INVOICE_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
              className="sm:w-40"
            />
            <Select
              aria-label="Sort invoices"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              options={(Object.keys(SORTS) as SortKey[]).map((k) => ({ value: k, label: SORTS[k].label }))}
              className="sm:w-48"
            />
          </div>
        </div>

        {error ? (
          <div className="p-4">
            <Alert tone="danger" title="Couldn't load invoices" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
              {errorMessage(error)}
            </Alert>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={<Search />}
              title="No matching invoices"
              description="Try a different search or clear the filters."
              action={
                <Button variant="secondary" onClick={() => { setSearch(""); setStatus(""); }}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<FileText />}
              title="No invoices yet"
              description="Create your first invoice manually or let AI draft it for you."
              action={
                <Button variant="gradient" leftIcon={<Sparkles />} onClick={() => setAiOpen(true)}>
                  Create with AI
                </Button>
              }
            />
          )
        ) : (
          <>
            <InvoiceTable invoices={pageItems} onDelete={setToDelete} />
            {pageCount > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                  {filtered.length}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" leftIcon={<ChevronLeft />} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                    Previous
                  </Button>
                  <Button size="sm" variant="secondary" rightIcon={<ChevronRight />} disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <AiInvoiceModal open={aiOpen} onClose={() => setAiOpen(false)} />
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete invoice?"
        description={toDelete ? `${toDelete.invoiceNumber} will be permanently deleted. This can't be undone.` : undefined}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
