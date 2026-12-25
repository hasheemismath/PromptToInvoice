"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Wand2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { generateInvoiceDraft } from "@/lib/api/ai";
import { errorMessage, isPlanLimitError } from "@/lib/api/client";
import { MAX_PROMPT_CHARS } from "@/lib/constants";
import { setPendingDraft } from "@/lib/invoices/draft-handoff";
import { emptyItem } from "@/lib/invoices/defaults";

const EXAMPLES = [
  "Invoice Acme Corp (billing@acme.com) for 12 hours of web development at $95/hour and a $300 hosting setup fee. Due in 14 days.",
  "Bill Müller GmbH €1,800 for brand identity design and €450 for a logo animation, 19% VAT, payment due in 30 days.",
];

interface AiInvoiceModalProps {
  open: boolean;
  onClose: () => void;
}

/** Turns a plain-language description into a draft, then opens it in the editor for review. */
export function AiInvoiceModal({ open, onClose }: AiInvoiceModalProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);

  const trimmed = prompt.trim();
  const tooLong = prompt.length > MAX_PROMPT_CHARS;

  async function handleGenerate() {
    if (!trimmed || tooLong) return;
    setLoading(true);
    setError(null);
    setLimitReached(false);
    try {
      const draft = await generateInvoiceDraft(trimmed);
      if (draft.items.length === 0) {
        throw new Error("No line items were found. Describe the work and the amounts, then try again.");
      }
      setPendingDraft({ ...draft, items: draft.items.map((it) => ({ ...it, id: emptyItem().id })) });
      onClose();
      setPrompt("");
      router.push("/app/invoices/new?source=ai");
    } catch (err) {
      setLimitReached(isPlanLimitError(err));
      setError(errorMessage(err, "AI generation failed."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!loading}
      size="lg"
      icon={<Sparkles />}
      title="Create an invoice with AI"
      description="Describe the work in plain language. You'll review the draft before anything is saved."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="gradient"
            leftIcon={<Wand2 />}
            loading={loading}
            disabled={!trimmed || tooLong}
            onClick={handleGenerate}
          >
            {loading ? "Generating…" : "Generate draft"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Textarea
            aria-label="Invoice description"
            rows={6}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void handleGenerate();
            }}
            placeholder="e.g. Invoice Jane Doe for a 3-page website at $1,500 plus 2 hours of support at $80/h, due in 2 weeks."
            disabled={loading}
            aria-invalid={tooLong || undefined}
          />
          <div className="mt-1 flex justify-between text-xs text-muted-foreground">
            <span>Tip: ⌘/Ctrl + Enter to generate</span>
            <span className={tooLong ? "text-danger" : undefined}>
              {prompt.length.toLocaleString()} / {MAX_PROMPT_CHARS.toLocaleString()}
            </span>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Try an example</p>
          <div className="flex flex-col gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={loading}
                onClick={() => setPrompt(ex)}
                className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {error &&
          (limitReached ? (
            <Alert
              tone="warning"
              title="Monthly AI limit reached"
              action={
                <LinkButton href="/app/billing" size="sm" variant="gradient" onClick={onClose}>
                  See plans
                </LinkButton>
              }
            >
              {error} You can still create invoices by hand.
            </Alert>
          ) : (
            <Alert tone="danger">{error}</Alert>
          ))}
      </div>
    </Modal>
  );
}
