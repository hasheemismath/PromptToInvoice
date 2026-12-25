"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Gauge, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PageSpinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { PLAN_LIMITS, PLAN_NAMES, PRO_PRICE_USD, type BillingInterval } from "@/config/plans";
import { openBillingPortal, startCheckout, syncCheckout } from "@/lib/api/billing";
import { errorMessage } from "@/lib/api/client";
import { useBilling } from "@/lib/hooks/use-billing";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { BillingSummary, UsageMeter } from "@/types/billing";

interface BillingPageProps {
  /** "success" or "cancelled" when returning from Stripe Checkout. */
  checkout?: "success" | "cancelled";
  sessionId?: string;
  /** Interval picked on the pricing page. */
  initialInterval?: BillingInterval;
}

const STATUS_NOTES: Record<string, { tone: "warning" | "danger"; text: string }> = {
  past_due: {
    tone: "warning",
    text: "Your last payment failed. Stripe will retry it; update your card in Manage billing to keep Pro.",
  },
  unpaid: { tone: "danger", text: "Your subscription is unpaid, so you're back on the Starter limits." },
  incomplete: { tone: "warning", text: "Your payment wasn't completed. Try upgrading again." },
};

function monthLabel(period: string): string {
  const date = new Date(`${period}-01T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function Meter({ label, meter }: { label: string; meter: UsageMeter }) {
  const unlimited = meter.limit === null;
  const pct = unlimited ? 0 : Math.min(100, (meter.used / Math.max(1, meter.limit ?? 1)) * 100);
  const full = !unlimited && meter.used >= (meter.limit ?? 0);
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className={cn("tabular-nums", full ? "font-semibold text-danger" : "text-muted-foreground")}>
          {unlimited ? `${meter.used} · Unlimited` : `${meter.used} / ${meter.limit}`}
        </span>
      </div>
      {!unlimited && (
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={meter.limit ?? 0}
          aria-valuenow={meter.used}
        >
          <div
            className={cn("h-full rounded-full transition-[width]", full ? "bg-danger" : pct >= 80 ? "bg-warning" : "bg-primary")}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

function CurrentPlan({ billing, onManage, managing }: { billing: BillingSummary; onManage: () => void; managing: boolean }) {
  const isPro = billing.plan === "pro";
  const note = STATUS_NOTES[billing.status];
  return (
    <Card>
      <CardHeader
        icon={<CreditCard />}
        title="Current plan"
        action={
          billing.hasCustomer && billing.billingEnabled ? (
            <Button size="sm" variant="secondary" loading={managing} onClick={onManage}>
              Manage billing
            </Button>
          ) : null
        }
      />
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-2xl font-bold tracking-tight text-foreground">{PLAN_NAMES[billing.plan]}</p>
          <Badge tone={isPro ? "primary" : "neutral"}>{isPro ? "Pro" : "Free"}</Badge>
        </div>
        {isPro ? (
          <p className="text-sm text-muted-foreground">
            ${PRO_PRICE_USD[billing.interval ?? "month"]} / {billing.interval ?? "month"}
            {" · "}
            {billing.cancelAt
              ? `Ends on ${formatDate(billing.cancelAt)}. You won't be charged again.`
              : `Renews on ${formatDate(billing.currentPeriodEnd)}.`}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {PLAN_LIMITS.free.invoicesPerMonth} invoices and {PLAN_LIMITS.free.aiPerMonth} AI drafts every month, free.
          </p>
        )}
        {note && <Alert tone={note.tone}>{note.text}</Alert>}
      </CardBody>
    </Card>
  );
}

function UpgradeCard({
  interval,
  onIntervalChange,
  onUpgrade,
  loading,
}: {
  interval: BillingInterval;
  onIntervalChange: (value: BillingInterval) => void;
  onUpgrade: () => void;
  loading: boolean;
}) {
  const price = PRO_PRICE_USD[interval];
  const perks = [
    "Unlimited invoices",
    `${PLAN_LIMITS.pro.aiPerMonth} AI drafts per month`,
    "Cancel anytime from Manage billing",
  ];
  return (
    <Card className="border-primary ring-1 ring-primary">
      <CardHeader icon={<Sparkles />} title={`Upgrade to ${PLAN_NAMES.pro}`} description="For freelancers who invoice every week." />
      <CardBody className="space-y-5">
        <SegmentedControl
          label="Billing period"
          value={interval}
          onChange={onIntervalChange}
          options={[
            { value: "month", label: "Monthly" },
            { value: "year", label: "Yearly (save 20%)" },
          ]}
        />
        <p className="flex items-baseline gap-1">
          <span className="text-4xl font-bold tracking-tight text-foreground">${price}</span>
          <span className="text-sm text-muted-foreground">/ {interval}</span>
          {interval === "year" && <span className="ml-2 text-sm text-muted-foreground">(${price / 12} / month)</span>}
        </p>
        <ul className="space-y-2 text-sm">
          {perks.map((perk) => (
            <li key={perk} className="flex items-start gap-2 text-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-success" /> {perk}
            </li>
          ))}
        </ul>
        <Button variant="gradient" fullWidth loading={loading} onClick={onUpgrade}>
          Continue to secure checkout
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Payment is handled by Stripe. Your card details never reach our servers.
        </p>
      </CardBody>
    </Card>
  );
}

export function BillingPage({ checkout, sessionId, initialInterval }: BillingPageProps) {
  const router = useRouter();
  const toast = useToast();
  const { data: billing, error, isLoading, reload, setData } = useBilling();
  const [interval, setBillingInterval] = useState<BillingInterval>(initialInterval ?? "month");
  const [redirecting, setRedirecting] = useState<"checkout" | "portal" | null>(null);
  const [syncing, setSyncing] = useState(checkout === "success" && Boolean(sessionId));
  const handledReturn = useRef(false);

  // Returning from Stripe Checkout: confirm the session server-side, then clean the URL.
  useEffect(() => {
    if (handledReturn.current || !checkout) return;
    handledReturn.current = true;
    if (checkout === "cancelled") {
      toast.info("Checkout cancelled", "You haven't been charged.");
      router.replace("/app/billing");
      return;
    }
    if (!sessionId) return;
    syncCheckout(sessionId)
      .then((summary) => {
        setData(() => summary);
        if (summary.plan === "pro") toast.success(`Welcome to ${PLAN_NAMES.pro}!`, "Your plan is active.");
        else toast.info("Payment received", "Your plan will update in a few seconds. Refresh if it doesn't.");
      })
      .catch((err: unknown) => toast.error("Couldn't confirm your payment yet", errorMessage(err)))
      .finally(() => {
        setSyncing(false);
        router.replace("/app/billing");
      });
  }, [checkout, sessionId, router, toast, setData]);

  async function go(kind: "checkout" | "portal") {
    setRedirecting(kind);
    try {
      const url = kind === "checkout" ? await startCheckout(interval) : await openBillingPortal();
      window.location.assign(url);
    } catch (err) {
      toast.error(kind === "checkout" ? "Couldn't start checkout" : "Couldn't open billing", errorMessage(err));
      setRedirecting(null);
      reload();
    }
  }

  if (isLoading || syncing) return <PageSpinner label={syncing ? "Confirming your payment…" : "Loading billing…"} />;
  if (error || !billing) {
    return (
      <Alert
        tone="danger"
        title="Couldn't load billing"
        action={
          <Button size="sm" variant="secondary" onClick={reload}>
            Retry
          </Button>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Your plan, this month's usage and payment settings." />

      {!billing.billingEnabled && (
        <Alert tone="warning" title="Billing isn't set up yet">
          Add the Stripe settings to the server environment to enable upgrades.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <CurrentPlan billing={billing} onManage={() => void go("portal")} managing={redirecting === "portal"} />
          <Card>
            <CardHeader
              icon={<Gauge />}
              title="Usage this month"
              description={`${monthLabel(billing.usage.period)} · resets on the 1st (UTC)`}
            />
            <CardBody className="space-y-5">
              <Meter label="Invoices created" meter={billing.usage.invoices} />
              <Meter label="AI drafts" meter={billing.usage.ai} />
            </CardBody>
          </Card>
        </div>

        {billing.plan === "free" && billing.billingEnabled && (
          <UpgradeCard
            interval={interval}
            onIntervalChange={setBillingInterval}
            onUpgrade={() => void go("checkout")}
            loading={redirecting === "checkout"}
          />
        )}
      </div>
    </div>
  );
}
