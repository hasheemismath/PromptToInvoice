import type { Metadata } from "next";
import { BillingPage } from "@/components/billing/billing-page";
import { isBillingInterval } from "@/config/plans";

export const metadata: Metadata = { title: "Billing" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function Billing({ searchParams }: PageProps<"/app/billing">) {
  const params = await searchParams;
  const checkout = first(params.checkout);
  const sessionId = first(params.session_id);
  const upgrade = first(params.upgrade);
  return (
    <BillingPage
      checkout={checkout === "success" || checkout === "cancelled" ? checkout : undefined}
      sessionId={sessionId}
      initialInterval={isBillingInterval(upgrade) ? upgrade : undefined}
    />
  );
}
