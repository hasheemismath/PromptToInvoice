import { z } from "zod";
import { handler, ok, readJson, requireUserId } from "@/lib/server/http";
import { getBillingSummary, syncCheckoutSession } from "@/lib/server/billing";

const syncInput = z.object({ sessionId: z.string().regex(/^cs_[A-Za-z0-9_]{1,250}$/, "Invalid session id") });

// POST /api/billing/sync { sessionId } -> BillingSummary
// Runs when the user returns from Checkout, in case the webhook hasn't arrived yet.
// The session is re-read from Stripe and must belong to this user.
export const POST = handler(async (request) => {
  const ownerId = await requireUserId();
  const { sessionId } = syncInput.parse(await readJson(request, 1024));
  await syncCheckoutSession(ownerId, sessionId);
  return ok(await getBillingSummary(ownerId));
});
