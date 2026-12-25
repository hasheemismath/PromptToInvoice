import { getDb } from "@/lib/db";
import { handler, ok, requireUserId, HttpError } from "@/lib/server/http";
import { requireStripeConfig } from "@/lib/server/stripe";

// POST /api/billing/portal -> { url } of the Stripe Customer Portal for the signed-in user only
export const POST = handler(async () => {
  const ownerId = await requireUserId();
  const { stripe, appUrl } = requireStripeConfig();

  const account = await getDb().billingAccount.findUnique({ where: { ownerId } });
  if (!account) throw new HttpError(404, "No billing account yet. Upgrade first to manage billing.");

  const session = await stripe.billingPortal.sessions.create({
    customer: account.stripeCustomerId,
    return_url: `${appUrl}/app/billing`,
  });
  return ok({ url: session.url });
});
