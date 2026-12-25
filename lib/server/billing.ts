import "server-only";
import type Stripe from "stripe";
import { currentUser } from "@clerk/nextjs/server";
import { Prisma, type BillingAccount, type PrismaClient } from "@/lib/generated/prisma";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/server/http";
import { intervalForPrice, isBillingConfigured, requireStripeConfig } from "@/lib/server/stripe";
import { PLAN_LIMITS, PLAN_NAMES, type PlanId, type PlanLimits } from "@/config/plans";
import type { BillingSummary } from "@/types/billing";

/** Subscription statuses that keep Pro on. past_due = Stripe is still retrying the card. */
const PRO_STATUSES = new Set(["active", "trialing", "past_due"]);

/** Extra time after the period end before Pro turns off, in case a renewal webhook is late. */
const PERIOD_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

/** Largest value of a Postgres int4, used as "no limit". */
const NO_LIMIT = 2_147_483_647;

type Db = PrismaClient | Prisma.TransactionClient;

/** "YYYY-MM" for the current calendar month in UTC. */
export function currentPeriod(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

function hasActivePro(account: BillingAccount | null, now = Date.now()): boolean {
  if (!account || account.plan !== "pro" || !PRO_STATUSES.has(account.status)) return false;
  if (account.currentPeriodEnd && account.currentPeriodEnd.getTime() + PERIOD_GRACE_MS < now) return false;
  return true;
}

export interface Entitlements {
  plan: PlanId;
  limits: PlanLimits;
  account: BillingAccount | null;
}

export async function getEntitlements(ownerId: string, db: Db = getDb()): Promise<Entitlements> {
  const account = await db.billingAccount.findUnique({ where: { ownerId } });
  const plan: PlanId = hasActivePro(account) ? "pro" : "free";
  return { plan, limits: PLAN_LIMITS[plan], account };
}

// ---------------------------------------------------------------------------
// Usage quotas
// ---------------------------------------------------------------------------

type Counter = "invoicesCreated" | "aiGenerations";

// Column names can't be query parameters, so they come from this fixed map only.
const COUNTER_SQL: Record<Counter, Prisma.Sql> = {
  invoicesCreated: Prisma.raw('"invoicesCreated"'),
  aiGenerations: Prisma.raw('"aiGenerations"'),
};

/**
 * Atomically adds 1 to this month's counter, but only while it is below `limit`.
 * One statement, so two parallel requests can't both take the last slot.
 * Returns false when the limit is already reached.
 */
async function tryIncrement(db: Db, ownerId: string, counter: Counter, limit: number): Promise<boolean> {
  const col = COUNTER_SQL[counter];
  const period = currentPeriod();
  const rows = await db.$queryRaw<Array<{ ok: number }>>`
    INSERT INTO "UsageCounter" ("ownerId", "period", ${col}, "updatedAt")
    VALUES (${ownerId}, ${period}, 1, now())
    ON CONFLICT ("ownerId", "period") DO UPDATE
      SET ${col} = "UsageCounter".${col} + 1, "updatedAt" = now()
      WHERE "UsageCounter".${col} < ${limit}
    RETURNING 1 AS ok`;
  return rows.length > 0;
}

function limitError(kind: "invoices" | "ai", plan: PlanId, limit: number): HttpError {
  const what = kind === "invoices" ? `${limit} invoices` : `${limit} AI drafts`;
  const message =
    plan === "free"
      ? `You've used all ${what} included in the ${PLAN_NAMES.free} plan this month. Upgrade to ${PLAN_NAMES.pro} for more.`
      : `You've reached this month's fair-use limit of ${what}. It resets on the 1st.`;
  return new HttpError(402, message, { code: "PLAN_LIMIT", plan });
}

/** Counts one new invoice. Call inside the same transaction that creates it. */
export async function consumeInvoiceQuota(tx: Prisma.TransactionClient, ownerId: string): Promise<void> {
  const { plan, limits } = await getEntitlements(ownerId, tx);
  const limit = limits.invoicesPerMonth ?? NO_LIMIT;
  if (!(await tryIncrement(tx, ownerId, "invoicesCreated", limit))) throw limitError("invoices", plan, limit);
}

/** Counts one AI draft before calling OpenAI. */
export async function consumeAiQuota(ownerId: string): Promise<void> {
  const db = getDb();
  const { plan, limits } = await getEntitlements(ownerId, db);
  if (!(await tryIncrement(db, ownerId, "aiGenerations", limits.aiPerMonth))) {
    throw limitError("ai", plan, limits.aiPerMonth);
  }
}

/** Gives back an AI draft when OpenAI failed, so users don't lose quota to our errors. */
export async function refundAiQuota(ownerId: string): Promise<void> {
  await getDb().usageCounter.updateMany({
    where: { ownerId, period: currentPeriod(), aiGenerations: { gt: 0 } },
    data: { aiGenerations: { decrement: 1 } },
  });
}

// ---------------------------------------------------------------------------
// Summary for the billing page
// ---------------------------------------------------------------------------

export async function getBillingSummary(ownerId: string): Promise<BillingSummary> {
  const db = getDb();
  const [{ plan, limits, account }, usage] = await Promise.all([
    getEntitlements(ownerId, db),
    db.usageCounter.findUnique({ where: { ownerId_period: { ownerId, period: currentPeriod() } } }),
  ]);
  const isPro = plan === "pro";
  return {
    plan,
    status: account?.status ?? "none",
    interval: isPro ? intervalForPrice(account?.stripePriceId) : null,
    currentPeriodEnd: isPro ? (account?.currentPeriodEnd?.toISOString() ?? null) : null,
    cancelAt: isPro ? (account?.cancelAt?.toISOString() ?? null) : null,
    hasCustomer: Boolean(account),
    billingEnabled: isBillingConfigured(),
    usage: {
      period: currentPeriod(),
      invoices: { used: usage?.invoicesCreated ?? 0, limit: limits.invoicesPerMonth },
      ai: { used: usage?.aiGenerations ?? 0, limit: limits.aiPerMonth },
    },
  };
}

// ---------------------------------------------------------------------------
// Stripe customers and subscriptions
// ---------------------------------------------------------------------------

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
}

/** The user's Stripe customer id, creating the customer (and our record of it) on first use. */
export async function getOrCreateCustomer(ownerId: string): Promise<string> {
  const db = getDb();
  const existing = await db.billingAccount.findUnique({ where: { ownerId } });
  if (existing) return existing.stripeCustomerId;

  const { stripe } = requireStripeConfig();
  const user = await currentUser();
  const customer = await stripe.customers.create({
    email: user?.primaryEmailAddress?.emailAddress,
    name: user?.fullName ?? undefined,
    metadata: { ownerId },
  });

  try {
    await db.billingAccount.create({ data: { ownerId, stripeCustomerId: customer.id } });
    return customer.id;
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    // A parallel request created the account first: use theirs, remove our duplicate.
    await stripe.customers.del(customer.id).catch(() => undefined);
    const winner = await db.billingAccount.findUnique({ where: { ownerId } });
    if (!winner) throw err;
    return winner.stripeCustomerId;
  }
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/**
 * Re-reads a subscription from Stripe and stores its current state.
 * Always fetches fresh data, so webhooks arriving late or out of order are harmless.
 */
export async function syncSubscription(subscriptionId: string): Promise<void> {
  const { stripe } = requireStripeConfig();
  const sub: Stripe.Subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId = idOf(sub.customer);
  if (!customerId) return;

  const db = getDb();
  // The customer was created by our server, so this row is the trusted customer ↔ user link.
  const account = await db.billingAccount.findUnique({ where: { stripeCustomerId: customerId } });
  if (!account) {
    console.warn("Stripe subscription for unknown customer", { subscriptionId: sub.id });
    return;
  }

  const live = PRO_STATUSES.has(sub.status);
  // Never let an old, ended subscription overwrite a different one that is still running.
  if (account.stripeSubscriptionId && account.stripeSubscriptionId !== sub.id && !live && hasActivePro(account)) {
    return;
  }

  const item = sub.items.data[0];
  const priceId = item?.price.id ?? null;
  const isOurProPrice = intervalForPrice(priceId) !== null;
  const periodEnds = sub.items.data.map((it) => it.current_period_end);
  const currentPeriodEnd = periodEnds.length ? new Date(Math.max(...periodEnds) * 1000) : null;
  const cancelAt = sub.cancel_at
    ? new Date(sub.cancel_at * 1000)
    : sub.cancel_at_period_end
      ? currentPeriodEnd
      : null;

  await db.billingAccount.update({
    where: { id: account.id },
    data: {
      stripeSubscriptionId: sub.id,
      stripePriceId: priceId,
      plan: live && isOurProPrice ? "pro" : "free",
      status: sub.status,
      currentPeriodEnd,
      cancelAt: live ? cancelAt : null,
    },
  });
}

/** The subscription id an event refers to, for the events we handle; null otherwise. */
export function subscriptionIdFromEvent(event: Stripe.Event): string | null {
  switch (event.type) {
    case "checkout.session.completed":
      return event.data.object.mode === "subscription" ? idOf(event.data.object.subscription) : null;
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return event.data.object.id;
    case "invoice.paid":
    case "invoice.payment_failed":
      return idOf(event.data.object.parent?.subscription_details?.subscription);
    default:
      return null;
  }
}

/** Applies a verified webhook event once. Redeliveries of the same event id are skipped. */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  const db = getDb();
  if (await db.stripeEvent.findUnique({ where: { id: event.id } })) return;

  const subscriptionId = subscriptionIdFromEvent(event);
  if (subscriptionId) await syncSubscription(subscriptionId);

  // Recorded after success: if syncing failed, Stripe retries and we try again.
  await db.stripeEvent.create({ data: { id: event.id, type: event.type } }).catch((err: unknown) => {
    if (!isUniqueViolation(err)) throw err;
  });
}

/** Ensures a Checkout session belongs to this user before trusting it. */
export async function syncCheckoutSession(ownerId: string, sessionId: string): Promise<void> {
  const { stripe } = requireStripeConfig();
  const account = await getDb().billingAccount.findUnique({ where: { ownerId } });
  if (!account) throw new HttpError(404, "Checkout session not found.");

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    throw new HttpError(404, "Checkout session not found.");
  }
  if (session.client_reference_id !== ownerId || idOf(session.customer) !== account.stripeCustomerId) {
    throw new HttpError(404, "Checkout session not found.");
  }
  const subscriptionId = session.mode === "subscription" ? idOf(session.subscription) : null;
  if (subscriptionId) await syncSubscription(subscriptionId);
}
