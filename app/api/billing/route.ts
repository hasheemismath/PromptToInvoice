import { handler, ok, requireUserId } from "@/lib/server/http";
import { getBillingSummary } from "@/lib/server/billing";

// GET /api/billing -> the signed-in user's plan, renewal info and this month's usage.
export const GET = handler(async () => {
  const ownerId = await requireUserId();
  return ok(await getBillingSummary(ownerId));
});
