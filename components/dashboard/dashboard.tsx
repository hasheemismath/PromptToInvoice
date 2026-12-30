"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, CheckCircle2, Clock, FilePlus2, FileText, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/link-button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { AiInvoiceModal } from "@/components/invoices/ai-invoice-modal";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { errorMessage } from "@/lib/api/client";
import { useBusinessProfile } from "@/lib/hooks/use-business-profile";
import { useInvoices } from "@/lib/hooks/use-invoices";
import { formatMoneyByCurrency, summarizeInvoices, type MoneyByCurrency } from "@/lib/invoices/stats";

export function Dashboard() {
  const { data: invoices, error, isLoading, reload } = useInvoices();
  const { data: profile, isLoading: profileLoading } = useBusinessProfile();
  const [aiOpen, setAiOpen] = useState(false);

  const stats = useMemo(() => summarizeInvoices(invoices ?? []), [invoices]);
  const recent = useMemo(() => (invoices ?? []).slice(0, 5), [invoices]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="An overview of your invoices and payments."
        actions={
          <>
            <Button variant="secondary" leftIcon={<Sparkles />} onClick={() => setAiOpen(true)}>
              Create with AI
            </Button>
            <LinkButton href="/app/invoices/new" variant="gradient">
              <FilePlus2 className="size-4" /> New invoice
            </LinkButton>
          </>
        }
      />

      {!profileLoading && profile === null && (
        <Alert
          tone="info"
          title="Set up your business profile"
          action={
            <LinkButton href="/app/business" size="sm" variant="soft">
              Set up
            </LinkButton>
          }
        >
          Your business details, logo and signature will be added to every invoice automatically.
        </Alert>
      )}

      {error ? (
        <Alert tone="danger" title="Couldn't load invoices" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
          {errorMessage(error)}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <StatCard
              label="Total invoices"
              value={stats.count}
              hint={`${stats.draftCount} draft${stats.draftCount === 1 ? "" : "s"}`}
              icon={<FileText />}
              tone="primary"
            />
            <StatCard
              label="Paid"
              value={<Amounts money={stats.paid} />}
              hint={`${stats.paidCount} invoice${stats.paidCount === 1 ? "" : "s"}`}
              icon={<CheckCircle2 />}
              tone="success"
            />
            <StatCard
              label="Outstanding"
              value={<Amounts money={stats.outstanding} />}
              hint={`${stats.outstandingCount} unpaid or overdue`}
              icon={<Clock />}
              tone="warning"
            />
            <StatCard
              label="Overdue"
              value={<Amounts money={stats.overdue} />}
              hint={`${stats.overdueCount} invoice${stats.overdueCount === 1 ? "" : "s"}`}
              icon={<AlertTriangle />}
              tone="danger"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent invoices"
            description="Your latest five invoices"
            action={
              <Link href="/app/invoices" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View all <ArrowRight className="size-4" />
              </Link>
            }
          />
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              icon={<FileText />}
              title="No invoices yet"
              description="Create your first invoice manually or let AI draft it for you."
              action={
                <Button variant="gradient" leftIcon={<Sparkles />} onClick={() => setAiOpen(true)}>
                  Create with AI
                </Button>
              }
            />
          ) : (
            <InvoiceTable invoices={recent} compact />
          )}
        </Card>

        <Card>
          <CardHeader title="Quick actions" />
          <div className="flex flex-col gap-2 p-4">
            <QuickAction icon={<Sparkles />} title="Create with AI" description="Describe the work, get a draft" onClick={() => setAiOpen(true)} />
            <QuickAction icon={<FilePlus2 />} title="New invoice" description="Start from a blank form" href="/app/invoices/new" />
            <QuickAction icon={<FileText />} title="All invoices" description="Search, filter and manage" href="/app/invoices" />
            <QuickAction icon={<Building2 />} title="Business profile" description="Details, logo and signature" href="/app/business" />
          </div>
        </Card>
      </div>

      <AiInvoiceModal open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

/** Each currency on its own line. */
function Amounts({ money }: { money: MoneyByCurrency }) {
  return formatMoneyByCurrency(money).map((amount) => (
    <span key={amount} className="block whitespace-nowrap">
      {amount}
    </span>
  ));
}

interface QuickActionProps {
  icon: ReactNode;
  title: string;
  description: string;
  href?: string;
  onClick?: () => void;
}

function QuickAction({ icon, title, description, href, onClick }: QuickActionProps) {
  const content = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary [&_svg]:size-5">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </>
  );
  const className = "group flex w-full items-center gap-3 rounded-lg p-3 transition-colors hover:bg-surface-muted";
  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}
