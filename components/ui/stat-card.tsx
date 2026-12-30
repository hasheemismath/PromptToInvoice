import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";
import { Card } from "@/components/ui/card";

const iconVariants = cva("flex size-10 items-center justify-center rounded-xl [&_svg]:size-5", {
  variants: {
    tone: {
      primary: "bg-primary-soft text-primary",
      success: "bg-success-soft text-success",
      warning: "bg-warning-soft text-warning",
      danger: "bg-danger-soft text-danger",
      neutral: "bg-surface-muted text-muted-foreground",
    },
  },
  defaultVariants: { tone: "primary" },
});

interface StatCardProps extends VariantProps<typeof iconVariants> {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, icon, hint, tone, className }: StatCardProps) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={iconVariants({ tone })}>{icon}</span>
      </div>
      {/* Full card width and no truncation, so an amount is never cut off. */}
      <div className="mt-2 text-2xl font-bold tracking-tight text-foreground">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}
