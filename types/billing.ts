import type { BillingInterval, PlanId } from "@/config/plans";

export interface UsageMeter {
  used: number;
  /** null = unlimited. */
  limit: number | null;
}

export interface BillingSummary {
  plan: PlanId;
  /** Stripe subscription status, or "none". */
  status: string;
  interval: BillingInterval | null;
  /** ISO date-time of the next renewal (Pro only). */
  currentPeriodEnd: string | null;
  /** ISO date-time when Pro will end, if the user cancelled. */
  cancelAt: string | null;
  /** True once the user has a Stripe customer, so the billing portal can open. */
  hasCustomer: boolean;
  /** False until the Stripe settings are in the server's environment. */
  billingEnabled: boolean;
  usage: {
    /** "YYYY-MM" (UTC). */
    period: string;
    invoices: UsageMeter;
    ai: UsageMeter;
  };
}
