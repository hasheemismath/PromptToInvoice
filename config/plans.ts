/**
 * Plans, prices and limits: the single source of truth for billing.
 * Shared by the server (limit checks) and the client (pricing and billing pages).
 * Prices here are for display only; what Stripe charges comes from the price ids in env.
 */

export const PLAN_IDS = ["free", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export function isBillingInterval(value: unknown): value is BillingInterval {
  return typeof value === "string" && (BILLING_INTERVALS as readonly string[]).includes(value);
}

export interface PlanLimits {
  /** Invoices that can be created per calendar month (UTC). null = unlimited. */
  invoicesPerMonth: number | null;
  /** AI drafts per calendar month (UTC). Pro has a fair-use cap to bound OpenAI cost. */
  aiPerMonth: number;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { invoicesPerMonth: 5, aiPerMonth: 5 },
  pro: { invoicesPerMonth: null, aiPerMonth: 300 },
};

export const PLAN_NAMES: Record<PlanId, string> = {
  free: "Starter",
  pro: "Professional",
};

/** Annual billing discount (fraction), shown on the pricing page. */
export const ANNUAL_DISCOUNT = 0.2;

/** Display prices in USD. Must match the prices created in Stripe. */
export const PRO_PRICE_USD: Record<BillingInterval, number> = {
  month: 15,
  year: 15 * 12 * (1 - ANNUAL_DISCOUNT), // 144
};
