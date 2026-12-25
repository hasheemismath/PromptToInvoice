import { handler, isRecord, ok, readJson, requireUserId, HttpError } from "@/lib/server/http";
import { checkRateLimit, extractInvoiceDraft } from "@/lib/server/ai";
import { consumeAiQuota, refundAiQuota } from "@/lib/server/billing";
import { getProfile } from "@/lib/server/business-profile";
import { MAX_PROMPT_CHARS } from "@/lib/constants";
import { todayString } from "@/lib/utils/format";
import type { InvoiceDraft } from "@/types/invoice";

// POST /api/ai/generate  { prompt } -> { success, data: InvoiceDraft }
// Returns a draft only; the client saves it through POST /api/invoices.
export const POST = handler(async (request) => {
  const ownerId = await requireUserId();
  const body = await readJson(request, 64 * 1024);
  const prompt = isRecord(body) && typeof body.prompt === "string" ? body.prompt.trim() : "";

  if (!prompt) throw new HttpError(400, "Prompt text is required.");
  if (prompt.length > MAX_PROMPT_CHARS) {
    throw new HttpError(400, `Prompt is too long (max ${MAX_PROMPT_CHARS} characters).`);
  }

  checkRateLimit(ownerId);
  // Counted before calling OpenAI (so parallel requests can't overspend), refunded on failure.
  await consumeAiQuota(ownerId);

  const today = todayString();
  let draft: Awaited<ReturnType<typeof extractInvoiceDraft>>;
  let profile: Awaited<ReturnType<typeof getProfile>>;
  try {
    [draft, profile] = await Promise.all([extractInvoiceDraft(prompt, today), getProfile(ownerId)]);
  } catch (err) {
    await refundAiQuota(ownerId).catch(() => undefined);
    throw err;
  }

  const result: InvoiceDraft = {
    invoiceNumber: "",
    issueDate: today,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate) ? draft.dueDate : "",
    currency: draft.currency || "USD",
    status: "draft",
    client: draft.client,
    items: draft.items
      .filter((it) => it.description.trim())
      .map((it, i) => ({
        id: String(i + 1),
        description: it.description.trim(),
        qty: Math.max(0, Number(it.qty) || 0),
        unitPrice: Math.max(0, Number(it.unitPrice) || 0),
      })),
    taxPercent:
      draft.taxPercent > 0 ? Math.min(100, draft.taxPercent) : Number(profile?.defaultTaxPercent ?? 0),
    notes: draft.notes,
    // "From" details come from the user's saved business profile, never from the AI.
    fromBusinessName: profile?.businessName ?? "",
    fromEmail: profile?.email ?? "",
    fromAddress: profile?.address ?? "",
    fromPhone: profile?.phone ?? "",
    fromTaxId: profile?.taxId ?? "",
    logoDataUrl: profile?.logoUrl ?? null,
    stampDataUrl: profile?.stampUrl ?? null,
    signatureDataUrl: profile?.signatureUrl ?? null,
    signatureName: profile?.signatureOwnerName ?? "",
    signatureTitle: profile?.signatureOwnerTitle ?? "",
  };
  return ok(result);
});
