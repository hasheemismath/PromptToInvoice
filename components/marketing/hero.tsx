import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/link-button";
import { StatusBadge } from "@/components/invoices/status-badge";
import { formatCurrency } from "@/lib/utils/format";

const demoItems = [
  { description: "Website redesign", qty: 1, unitPrice: 2400 },
  { description: "SEO audit", qty: 1, unitPrice: 650 },
  { description: "Hosting setup (hours)", qty: 3, unitPrice: 85 },
];
const demoTotal = demoItems.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);

function DemoCard() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-4xl bg-gradient-to-br from-primary/20 to-accent/20 blur-2xl" aria-hidden />
      <Card className="relative overflow-hidden p-0 shadow-elevated">
        <div className="border-b border-border bg-surface-muted/60 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" /> Your prompt
          </div>
          <p className="mt-2 text-sm text-foreground">
            &ldquo;Invoice Acme Corp for the website redesign ($2,400), an SEO audit ($650) and 3 hours of hosting
            setup at $85/h. Due in 30 days.&rdquo;
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Bill to</p>
              <p className="font-semibold">Acme Corp</p>
            </div>
            <StatusBadge status="draft" size="sm" />
          </div>
          <ul className="mt-4 divide-y divide-border text-sm">
            {demoItems.map((it) => (
              <li key={it.description} className="flex justify-between py-2">
                <span className="text-muted-foreground">
                  {it.description}
                  {it.qty > 1 && ` × ${it.qty}`}
                </span>
                <span className="font-medium">{formatCurrency(it.qty * it.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2.5">
            <span className="text-sm font-medium text-primary">Total</span>
            <span className="text-lg font-bold text-primary">{formatCurrency(demoTotal)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-24 left-1/4 size-96 animate-blob rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-40 right-1/4 size-96 animate-blob rounded-full bg-accent/10 blur-3xl animation-delay-2000" />
      </div>
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <div>
          <Badge tone="primary" size="lg">
            <Sparkles className="size-3.5" /> AI-powered invoicing
          </Badge>
          <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Turn plain words into{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              professional invoices
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Describe the work you did and get a polished, ready-to-send invoice in seconds. No templates, no
            spreadsheets.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/signup" variant="gradient" size="lg" className="hover:shadow-3xl">
              Start for free <ArrowRight />
            </LinkButton>
            <LinkButton href="/#features" variant="secondary" size="lg">
              See how it works
            </LinkButton>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["Free plan available", "USD & EUR", "Print-ready PDFs"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <DemoCard />
      </div>
    </section>
  );
}
