"use client";

import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { StatusBadge } from "@/components/invoices/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import type { Invoice } from "@/types/invoice";

interface InvoiceTableProps {
  invoices: Invoice[];
  /** Fewer columns, no actions (dashboard). */
  compact?: boolean;
  onDelete?: (invoice: Invoice) => void;
}

export function InvoiceTable({ invoices, compact = false, onDelete }: InvoiceTableProps) {
  return (
    <>
      {/* Desktop */}
      <div className="hidden md:block">
        <Table>
          <THead>
            <tr>
              <TH>Invoice</TH>
              <TH>Client</TH>
              {!compact && <TH>Issued</TH>}
              <TH>Due</TH>
              <TH>Status</TH>
              <TH className="text-right">Amount</TH>
              {!compact && <TH className="text-right">Actions</TH>}
            </tr>
          </THead>
          <TBody>
            {invoices.map((inv) => (
              <TR key={inv.id}>
                <TD>
                  <Link href={`/app/invoices/${inv.id}`} className="font-medium text-foreground hover:text-primary">
                    {inv.invoiceNumber}
                  </Link>
                </TD>
                <TD>
                  <div className="max-w-[14rem] truncate">{inv.client.name || <span className="text-muted-foreground">—</span>}</div>
                  {!compact && inv.client.email && (
                    <div className="max-w-[14rem] truncate text-xs text-muted-foreground">{inv.client.email}</div>
                  )}
                </TD>
                {!compact && <TD className="whitespace-nowrap text-muted-foreground">{formatDate(inv.issueDate)}</TD>}
                <TD className="whitespace-nowrap text-muted-foreground">{formatDate(inv.dueDate)}</TD>
                <TD>
                  <StatusBadge status={inv.status} size="sm" />
                </TD>
                <TD className="whitespace-nowrap text-right font-semibold">{formatCurrency(inv.total, inv.currency)}</TD>
                {!compact && (
                  <TD>
                    <div className="flex justify-end gap-1">
                      <LinkButton href={`/app/invoices/${inv.id}`} variant="ghost" size="icon-sm" aria-label={`View ${inv.invoiceNumber}`}>
                        <Eye className="size-4" />
                      </LinkButton>
                      <LinkButton href={`/app/invoices/${inv.id}/edit`} variant="ghost" size="icon-sm" aria-label={`Edit ${inv.invoiceNumber}`}>
                        <Pencil className="size-4" />
                      </LinkButton>
                      {onDelete && (
                        <Button variant="danger-ghost" size="icon-sm" aria-label={`Delete ${inv.invoiceNumber}`} onClick={() => onDelete(inv)}>
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </TD>
                )}
              </TR>
            ))}
          </TBody>
        </Table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-border md:hidden">
        {invoices.map((inv) => (
          <li key={inv.id} className="flex items-center gap-3 px-4 py-3">
            <Link href={`/app/invoices/${inv.id}`} className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-medium text-foreground">{inv.invoiceNumber}</span>
                <StatusBadge status={inv.status} size="sm" />
              </div>
              <div className="mt-0.5 truncate text-sm text-muted-foreground">
                {inv.client.name || "No client"} · due {formatDate(inv.dueDate)}
              </div>
            </Link>
            <div className="text-right">
              <div className="font-semibold">{formatCurrency(inv.total, inv.currency)}</div>
              {!compact && (
                <div className="mt-1 flex justify-end gap-1">
                  <LinkButton href={`/app/invoices/${inv.id}/edit`} variant="ghost" size="icon-sm" aria-label={`Edit ${inv.invoiceNumber}`}>
                    <Pencil className="size-4" />
                  </LinkButton>
                  {onDelete && (
                    <Button variant="danger-ghost" size="icon-sm" aria-label={`Delete ${inv.invoiceNumber}`} onClick={() => onDelete(inv)}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
