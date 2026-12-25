import { apiFetch } from "@/lib/api/client";
import type { BillingInterval } from "@/config/plans";
import type { BillingSummary } from "@/types/billing";

export function getBilling(): Promise<BillingSummary> {
  return apiFetch<BillingSummary>("/api/billing");
}

/** Returns the Stripe Checkout URL to redirect to. */
export async function startCheckout(interval: BillingInterval): Promise<string> {
  const { url } = await apiFetch<{ url: string }>("/api/billing/checkout", { method: "POST", body: { interval } });
  return url;
}

/** Returns the Stripe Customer Portal URL to redirect to. */
export async function openBillingPortal(): Promise<string> {
  const { url } = await apiFetch<{ url: string }>("/api/billing/portal", { method: "POST" });
  return url;
}

/** After returning from Checkout: confirms the session with Stripe and returns the updated summary. */
export function syncCheckout(sessionId: string): Promise<BillingSummary> {
  return apiFetch<BillingSummary>("/api/billing/sync", { method: "POST", body: { sessionId } });
}
