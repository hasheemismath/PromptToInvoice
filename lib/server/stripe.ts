import "server-only";
import Stripe from "stripe";
import { type BillingInterval } from "@/config/plans";
import { HttpError } from "@/lib/server/http";

export interface StripeConfig {
  stripe: Stripe;
  /** Allowlist of the only prices this app will ever send to Checkout. */
  prices: Record<BillingInterval, string>;
  /** Absolute base URL for redirects. Never derived from the request's Host header. */
  appUrl: string;
}

let client: Stripe | undefined;

function readAppUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) return process.env.NODE_ENV === "production" ? null : "http://localhost:5173";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** True when every Stripe setting is present (used to show "billing not set up" in the UI). */
export function isBillingConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_WEBHOOK_SECRET &&
      process.env.STRIPE_PRICE_PRO_MONTHLY &&
      process.env.STRIPE_PRICE_PRO_YEARLY &&
      readAppUrl()
  );
}

/** Returns the Stripe client and settings, or throws 503 if billing isn't configured. */
export function requireStripeConfig(): StripeConfig {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const month = process.env.STRIPE_PRICE_PRO_MONTHLY;
  const year = process.env.STRIPE_PRICE_PRO_YEARLY;
  const appUrl = readAppUrl();
  if (!secretKey || !month || !year || !appUrl) {
    throw new HttpError(503, "Billing is not configured yet.");
  }
  // The SDK is pinned to one API version, so Stripe's responses always match these types.
  client ??= new Stripe(secretKey, { maxNetworkRetries: 2, typescript: true });
  return { stripe: client, prices: { month, year }, appUrl };
}

/** The webhook signing secret, or 503 when missing (unsigned events are never accepted). */
export function requireWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new HttpError(503, "Billing webhooks are not configured.");
  return secret;
}

/** Which interval a Stripe price id belongs to, or null if it isn't one of ours. */
export function intervalForPrice(priceId: string | null | undefined): BillingInterval | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY) return "month";
  if (priceId === process.env.STRIPE_PRICE_PRO_YEARLY) return "year";
  return null;
}
