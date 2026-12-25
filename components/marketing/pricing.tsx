"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/link-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SectionHeading } from "@/components/marketing/section-heading";
import { ANNUAL_DISCOUNT, pricingPlans, type PricingPlan } from "@/config/site";
import { cn } from "@/lib/utils/cn";

type Billing = "monthly" | "annual";

function priceLabel(plan: PricingPlan, billing: Billing) {
  if (plan.monthlyPrice === null) return { amount: "Custom", suffix: "" };
  if (plan.monthlyPrice === 0) return { amount: "Free", suffix: "" };
  const monthly = billing === "annual" ? plan.monthlyPrice * (1 - ANNUAL_DISCOUNT) : plan.monthlyPrice;
  return { amount: `$${Number.isInteger(monthly) ? monthly : monthly.toFixed(2)}`, suffix: "/month" };
}

export function Pricing() {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section id="pricing" className="scroll-mt-20 bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Pricing" title="Simple, transparent pricing" description="Start free. Upgrade when you grow." />

        <div className="mt-8 flex justify-center">
          <SegmentedControl
            label="Billing period"
            value={billing}
            onChange={setBilling}
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "annual", label: `Annual (save ${ANNUAL_DISCOUNT * 100}%)` },
            ]}
          />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {pricingPlans.map((plan) => {
            const { amount, suffix } = priceLabel(plan, billing);
            return (
              <Card
                key={plan.name}
                className={cn(
                  "relative flex flex-col p-6",
                  plan.highlighted && "border-primary shadow-elevated ring-1 ring-primary"
                )}
              >
                {plan.highlighted && (
                  <Badge tone="primary" className="absolute -top-3 left-6 bg-primary text-primary-foreground">
                    Most popular
                  </Badge>
                )}
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.audience}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight text-foreground">{amount}</span>
                  {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
                </p>
                {billing === "annual" && plan.monthlyPrice ? (
                  <p className="mt-1 text-xs text-muted-foreground">billed annually</p>
                ) : null}
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-foreground">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}
                    </li>
                  ))}
                </ul>
                {plan.href === null ? (
                  <Button variant="secondary" fullWidth disabled className="mt-8">
                    {plan.cta}
                  </Button>
                ) : (
                  <LinkButton
                    href={
                      plan.href === "upgrade"
                        ? `/app/billing?upgrade=${billing === "annual" ? "year" : "month"}`
                        : plan.href
                    }
                    variant={plan.highlighted ? "gradient" : "secondary"}
                    fullWidth
                    className="mt-8"
                  >
                    {plan.cta}
                  </LinkButton>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
