import { Badge, type BadgeProps } from "@/components/ui/badge";
import { STATUS_LABELS, type InvoiceStatus } from "@/lib/constants";

const tones: Record<InvoiceStatus, NonNullable<BadgeProps["tone"]>> = {
  draft: "neutral",
  unpaid: "warning",
  paid: "success",
  overdue: "danger",
};

export function StatusBadge({ status, size }: { status: InvoiceStatus; size?: BadgeProps["size"] }) {
  return (
    <Badge tone={tones[status]} size={size} dot>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
