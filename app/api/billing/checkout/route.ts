import { z } from "zod";
import { BILLING_INTERVALS, PLAN_NAMES } from "@/config/plans";
import { handler, ok, readJson, requireUserId, HttpError } from "@/lib/server/http";
import { getEntitlements, getOrCreateCustomer } from "@/lib/server/billing";
import { requireStripeConfig } from "@/lib/server/stripe";

// The client only chooses an interval. The price id comes from our own allowlist,
// so nobody can check out with a different price or amount.
const checkoutInput = z.object({ interval: z.enum(BILLING_INTERVALS) });

// POST /api/billing/checkout { interval } -> { url } of a Stripe Checkout page
export const POST = handler(async (request) => {
  const ownerId = await requireUserId();
  const { interval } = checkoutInput.parse(await readJson(request, 1024));
  const { stripe, prices, appUrl } = requireStripeConfig();

  const { plan } = await getEntitlements(ownerId);
  if (plan === "pro") {
    throw new HttpError(409, `You're already on ${PLAN_NAMES.pro}. Use "Manage billing" to change your plan.`);
  }

  const customer = await getOrCreateCustomer(ownerId);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: ownerId,
    line_items: [{ price: prices[interval], quantity: 1 }],
    subscription_data: { metadata: { ownerId } },
    metadata: { ownerId },
    success_url: `${appUrl}/app/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/app/billing?checkout=cancelled`,
  });
  if (!session.url) throw new HttpError(502, "Stripe did not return a checkout page. Please try again.");
  return ok({ url: session.url });
});
