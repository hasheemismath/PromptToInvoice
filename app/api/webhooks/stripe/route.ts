import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { handleStripeEvent } from "@/lib/server/billing";
import { HttpError } from "@/lib/server/http";
import { requireStripeConfig, requireWebhookSecret } from "@/lib/server/stripe";

const MAX_BODY_BYTES = 1024 * 1024;

// POST /api/webhooks/stripe — called by Stripe, not by users, so there is no Clerk auth.
// Trust comes only from the signature, checked against the raw, unparsed body.
export async function POST(request: Request): Promise<Response> {
  let stripe: Stripe;
  let secret: string;
  try {
    ({ stripe } = requireStripeConfig());
    secret = requireWebhookSecret();
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    return NextResponse.json({ received: false }, { status });
  }

  const signature = request.headers.get("stripe-signature");
  const length = Number(request.headers.get("content-length") || 0);
  if (!signature || length > MAX_BODY_BYTES) {
    return NextResponse.json({ received: false }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ received: false }, { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (err) {
    // Log ids only: event payloads contain customer names, emails and addresses.
    console.error("Stripe webhook failed", { id: event.id, type: event.type, error: err instanceof Error ? err.message : "unknown" });
    // A 500 makes Stripe retry the delivery later.
    return NextResponse.json({ received: false }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
