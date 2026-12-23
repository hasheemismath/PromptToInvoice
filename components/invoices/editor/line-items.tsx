"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Currency } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils/format";
import type { InvoiceItem } from "@/types/invoice";

interface LineItemsProps {
  items: InvoiceItem[];
  currency: Currency;
  error?: string;
  onAdd: () => void;
  onChange: (id: string, patch: Partial<InvoiceItem>) => void;
  onRemove: (id: string) => void;
}

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function LineItems({ items, currency, error, onAdd, onChange, onRemove }: LineItemsProps) {
  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-[1fr_6rem_8rem_8rem_2.25rem] gap-3 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
        <span>Description</span>
        <span>Qty</span>
        <span>Unit price</span>
        <span className="text-right">Amount</span>
        <span />
      </div>

      <ul className="space-y-3">
        {items.map((item, index) => (
          <li
            key={item.id}
            className="grid grid-cols-2 gap-3 rounded-xl border border-border p-3 md:grid-cols-[1fr_6rem_8rem_8rem_2.25rem] md:items-center md:border-0 md:p-0"
          >
            <div className="col-span-2 md:col-span-1">
              <Input
                aria-label={`Item ${index + 1} description`}
                placeholder="Description of the work or product"
                value={item.description}
                onChange={(e) => onChange(item.id, { description: e.target.value })}
              />
            </div>
            <Input
              aria-label={`Item ${index + 1} quantity`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={Number.isFinite(item.qty) ? item.qty : ""}
              onChange={(e) => onChange(item.id, { qty: toNumber(e.target.value) })}
            />
            <Input
              aria-label={`Item ${index + 1} unit price`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={Number.isFinite(item.unitPrice) ? item.unitPrice : ""}
              onChange={(e) => onChange(item.id, { unitPrice: toNumber(e.target.value) })}
            />
            <div className="flex items-center text-sm font-semibold text-foreground md:justify-end">
              <span className="mr-2 text-xs font-normal text-muted-foreground md:hidden">Amount</span>
              {formatCurrency(item.qty * item.unitPrice, currency)}
            </div>
            <div className="flex justify-end">
              <Button
                variant="danger-ghost"
                size="icon"
                aria-label={`Remove item ${index + 1}`}
                disabled={items.length === 1}
                onClick={() => onRemove(item.id)}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {error && <p className="text-xs text-danger">{error}</p>}

      <Button variant="soft" size="sm" leftIcon={<Plus />} onClick={onAdd}>
        Add item
      </Button>
    </div>
  );
}
