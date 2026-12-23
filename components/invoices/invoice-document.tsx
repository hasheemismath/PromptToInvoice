/* eslint-disable @next/next/no-img-element -- images are user-provided data: URLs */
import { formatCurrency, formatDate } from "@/lib/utils/format";
import { STATUS_LABELS } from "@/lib/constants";
import type { Invoice } from "@/types/invoice";

function Lines({ text }: { text: string }) {
  return <span className="whitespace-pre-line">{text}</span>;
}

/** The invoice as it appears on paper. `#print-area` is what gets printed. */
export function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const c = invoice.currency;
  return (
    <article id="print-area" className="print-preview-container rounded-xl text-sm text-slate-800">
      <header className="print-preview-header">
        <div className="print-preview-company-info">
          {invoice.logoDataUrl && <img src={invoice.logoDataUrl} alt="Logo" className="print-preview-logo" />}
          <h2 className="text-lg font-bold text-slate-900">{invoice.fromBusinessName || "Your business"}</h2>
          <div className="print-preview-address mt-1 space-y-0.5 text-slate-600">
            {invoice.fromAddress && <p><Lines text={invoice.fromAddress} /></p>}
            {invoice.fromEmail && <p>{invoice.fromEmail}</p>}
            {invoice.fromPhone && <p>{invoice.fromPhone}</p>}
            {invoice.fromTaxId && <p>Tax ID: {invoice.fromTaxId}</p>}
          </div>
        </div>
        <div className="print-preview-invoice-info">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">INVOICE</h1>
          <p className="mt-1 font-medium text-slate-700">{invoice.invoiceNumber}</p>
          <dl className="mt-3 space-y-0.5 text-slate-600">
            <div><dt className="inline">Issued: </dt><dd className="inline font-medium text-slate-800">{formatDate(invoice.issueDate)}</dd></div>
            {invoice.dueDate && (
              <div><dt className="inline">Due: </dt><dd className="inline font-medium text-slate-800">{formatDate(invoice.dueDate)}</dd></div>
            )}
            <div><dt className="inline">Status: </dt><dd className="inline font-medium text-slate-800">{STATUS_LABELS[invoice.status]}</dd></div>
          </dl>
        </div>
      </header>

      <section className="print-preview-section print-preview-flex">
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Bill to</h3>
          <p className="font-semibold text-slate-900">{invoice.client.name || "—"}</p>
          <div className="print-preview-address text-slate-600">
            {invoice.client.address && <p><Lines text={invoice.client.address} /></p>}
            {invoice.client.email && <p>{invoice.client.email}</p>}
            {invoice.client.phone && <p>{invoice.client.phone}</p>}
          </div>
        </div>
        <div className="sm:text-right">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Amount due</h3>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(invoice.total, c)}</p>
          <p className="text-slate-600">{c}</p>
        </div>
      </section>

      <table className="print-preview-table">
        <thead>
          <tr>
            <th style={{ width: "50%" }}>Description</th>
            <th className="text-right!">Qty</th>
            <th className="text-right!">Unit price</th>
            <th className="text-right!">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((it) => (
            <tr key={it.id}>
              <td>{it.description}</td>
              <td className="text-right">{it.qty}</td>
              <td className="text-right">{formatCurrency(it.unitPrice, c)}</td>
              <td className="text-right font-medium">{formatCurrency(it.qty * it.unitPrice, c)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="print-preview-flex items-start">
        <div className="max-w-sm flex-1">
          {invoice.notes && (
            <>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Notes</h3>
              <p className="text-slate-600"><Lines text={invoice.notes} /></p>
            </>
          )}
        </div>
        <dl className="print-preview-totals w-full max-w-xs space-y-1.5">
          <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd>{formatCurrency(invoice.subtotal, c)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Tax ({invoice.taxPercent}%)</dt><dd>{formatCurrency(invoice.tax, c)}</dd></div>
          <div className="flex justify-between border-t border-slate-300 pt-1.5 text-base font-bold text-slate-900">
            <dt>Total</dt><dd>{formatCurrency(invoice.total, c)}</dd>
          </div>
        </dl>
      </section>

      {(invoice.signatureDataUrl || invoice.stampDataUrl || invoice.signatureName) && (
        <section className="mt-12 flex items-end justify-end gap-8">
          {invoice.stampDataUrl && <img src={invoice.stampDataUrl} alt="Stamp" className="print-preview-stamp" />}
          <div className="text-center">
            {invoice.signatureDataUrl && <img src={invoice.signatureDataUrl} alt="Signature" className="print-preview-signature mx-auto" />}
            <div className="mt-1 min-w-48 border-t border-slate-400 pt-1">
              {invoice.signatureName && <p className="font-medium text-slate-900">{invoice.signatureName}</p>}
              {invoice.signatureTitle && <p className="text-xs text-slate-600">{invoice.signatureTitle}</p>}
            </div>
          </div>
        </section>
      )}

      <footer className="mt-12 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
        Thank you for your business.
      </footer>
    </article>
  );
}
