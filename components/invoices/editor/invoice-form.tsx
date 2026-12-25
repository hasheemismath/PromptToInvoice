"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CalendarDays, ListOrdered, PenLine, Save, StickyNote, User } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { ImageUpload } from "@/components/shared/image-upload";
import { LineItems } from "@/components/invoices/editor/line-items";
import { PartyFields } from "@/components/invoices/editor/party-fields";
import { ApiError, errorMessage, isPlanLimitError } from "@/lib/api/client";
import { createInvoice, updateInvoice } from "@/lib/api/invoices";
import { CURRENCIES, INVOICE_STATUSES, STATUS_LABELS, isInvoiceStatus } from "@/lib/constants";
import { emptyItem } from "@/lib/invoices/defaults";
import { clearPendingDraft } from "@/lib/invoices/draft-handoff";
import { computeTotals } from "@/lib/utils/invoice-math";
import { formatCurrency } from "@/lib/utils/format";
import type { InvoiceDraft, InvoiceItem, Party } from "@/types/invoice";

type Errors = Partial<Record<"invoiceNumber" | "clientName" | "items" | "dueDate" | "taxPercent", string>>;

function validate(draft: InvoiceDraft): Errors {
  const errors: Errors = {};
  if (!draft.client.name.trim()) errors.clientName = "Client name is required.";
  if (!draft.items.some((it) => it.description.trim())) errors.items = "Add at least one item with a description.";
  if (draft.dueDate && draft.issueDate && draft.dueDate < draft.issueDate) {
    errors.dueDate = "Due date can't be before the issue date.";
  }
  if (draft.taxPercent < 0 || draft.taxPercent > 100) errors.taxPercent = "Tax must be between 0 and 100%.";
  return errors;
}

interface InvoiceFormProps {
  initial: InvoiceDraft;
  /** Present when editing an existing invoice. */
  invoiceId?: string;
  fromAi?: boolean;
}

export function InvoiceForm({ initial, invoiceId, fromAi = false }: InvoiceFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<InvoiceDraft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  /** Set when the plan's monthly invoice limit blocks saving. */
  const [limitMessage, setLimitMessage] = useState<string | null>(null);
  const isEdit = Boolean(invoiceId);

  const totals = useMemo(() => computeTotals(draft.items, draft.taxPercent), [draft.items, draft.taxPercent]);

  const set = <K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setClient = (patch: Partial<Party>) => setDraft((d) => ({ ...d, client: { ...d.client, ...patch } }));
  const updateItem = (id: string, patch: Partial<InvoiceItem>) =>
    setDraft((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addItem = () => setDraft((d) => ({ ...d, items: [...d.items, emptyItem()] }));
  const removeItem = (id: string) =>
    setDraft((d) => ({ ...d, items: d.items.length > 1 ? d.items.filter((it) => it.id !== id) : d.items }));

  async function handleSave() {
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...draft, items: draft.items.filter((it) => it.description.trim()) };
      const saved = invoiceId ? await updateInvoice(invoiceId, payload) : await createInvoice(payload);
      clearPendingDraft();
      toast.success(isEdit ? "Invoice updated" : "Invoice created", saved.invoiceNumber);
      router.push(`/app/invoices/${saved.id}`);
      router.refresh();
    } catch (err) {
      if (isPlanLimitError(err)) {
        setLimitMessage(err.message);
        setSaving(false);
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setErrors((e) => ({ ...e, invoiceNumber: "This invoice number is already in use." }));
      }
      toast.error("Couldn't save invoice", errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void handleSave();
      }}
    >
      <PageHeader
        title={isEdit ? `Edit ${initial.invoiceNumber}` : fromAi ? "Review AI draft" : "New invoice"}
        description={
          fromAi
            ? "The AI filled in what it found. Check every field before saving."
            : isEdit
              ? "Update the invoice details below."
              : "Fill in the details below. Your business profile has been applied."
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => router.back()} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" leftIcon={<Save />} loading={saving}>
              {isEdit ? "Save changes" : "Save invoice"}
            </Button>
          </>
        }
      />

      {limitMessage && (
        <Alert
          tone="warning"
          title="Monthly invoice limit reached"
          action={
            <LinkButton href="/app/billing" size="sm" variant="gradient">
              See plans
            </LinkButton>
          }
        >
          {limitMessage} Your draft is still here, so you can save it after upgrading.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader icon={<CalendarDays />} title="Invoice details" />
            <CardBody className="grid gap-4 sm:grid-cols-3">
              <Field label="Invoice number" hint={!isEdit ? "Leave blank to auto-generate" : undefined} error={errors.invoiceNumber}>
                <Input
                  value={draft.invoiceNumber}
                  placeholder="INV-…"
                  onChange={(e) => set("invoiceNumber", e.target.value)}
                  required={isEdit}
                />
              </Field>
              <Field label="Issue date">
                <Input type="date" value={draft.issueDate} onChange={(e) => set("issueDate", e.target.value)} />
              </Field>
              <Field label="Due date" error={errors.dueDate}>
                <Input type="date" value={draft.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
              </Field>
            </CardBody>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader icon={<Building2 />} title="Bill from" description="Your business" />
              <CardBody>
                <PartyFields
                  nameLabel="Business name"
                  showTaxId
                  value={{
                    name: draft.fromBusinessName,
                    email: draft.fromEmail,
                    address: draft.fromAddress,
                    phone: draft.fromPhone,
                    taxId: draft.fromTaxId,
                  }}
                  onChange={(p) =>
                    setDraft((d) => ({
                      ...d,
                      ...(p.name !== undefined && { fromBusinessName: p.name }),
                      ...(p.email !== undefined && { fromEmail: p.email }),
                      ...(p.address !== undefined && { fromAddress: p.address }),
                      ...(p.phone !== undefined && { fromPhone: p.phone }),
                      ...(p.taxId !== undefined && { fromTaxId: p.taxId }),
                    }))
                  }
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader icon={<User />} title="Bill to" description="Your client" />
              <CardBody>
                <PartyFields
                  nameLabel="Client name"
                  nameRequired
                  nameError={errors.clientName}
                  value={draft.client}
                  onChange={setClient}
                />
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader icon={<ListOrdered />} title="Items" />
            <CardBody>
              <LineItems
                items={draft.items}
                currency={draft.currency}
                error={errors.items}
                onAdd={addItem}
                onChange={updateItem}
                onRemove={removeItem}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={<StickyNote />} title="Notes" description="Payment terms, bank details or a thank-you message" />
            <CardBody>
              <Textarea
                aria-label="Notes"
                rows={4}
                value={draft.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="e.g. Payment by bank transfer within 30 days. Thank you for your business!"
              />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="lg:sticky lg:top-24">
            <CardHeader title="Summary" />
            <CardBody className="space-y-5">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-foreground">Currency</span>
                <SegmentedControl
                  label="Currency"
                  value={draft.currency}
                  onChange={(v) => set("currency", v)}
                  options={CURRENCIES.map((c) => ({ value: c, label: c }))}
                />
              </div>
              <Field label="Status">
                <Select
                  value={draft.status}
                  onChange={(e) => isInvoiceStatus(e.target.value) && set("status", e.target.value)}
                  options={INVOICE_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
                />
              </Field>
              <Field label="Tax (%)" error={errors.taxPercent}>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="0.01"
                  value={draft.taxPercent}
                  onChange={(e) => set("taxPercent", Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>

              <dl className="space-y-2 rounded-xl bg-surface-muted/60 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium">{formatCurrency(totals.subtotal, draft.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tax ({draft.taxPercent}%)</dt>
                  <dd className="font-medium">{formatCurrency(totals.tax, draft.currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-bold text-primary">{formatCurrency(totals.total, draft.currency)}</dd>
                </div>
              </dl>

              <Button type="submit" variant="gradient" fullWidth leftIcon={<Save />} loading={saving}>
                {isEdit ? "Save changes" : "Save invoice"}
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={<PenLine />} title="Branding & signature" description="Shown on this invoice only" />
            <CardBody className="space-y-5">
              <ImageUpload label="Logo" value={draft.logoDataUrl} onChange={(v) => set("logoDataUrl", v)} />
              <ImageUpload label="Stamp" value={draft.stampDataUrl} onChange={(v) => set("stampDataUrl", v)} previewClassName="h-28" />
              <ImageUpload label="Signature" value={draft.signatureDataUrl} onChange={(v) => set("signatureDataUrl", v)} previewClassName="h-24" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Signer name">
                  <Input value={draft.signatureName} onChange={(e) => set("signatureName", e.target.value)} />
                </Field>
                <Field label="Signer title">
                  <Input value={draft.signatureTitle} onChange={(e) => set("signatureTitle", e.target.value)} />
                </Field>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </form>
  );
}
