import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Entry = [label: string, tone: BadgeTone];

/** Every status the API returns, with its word and tone (docs/DESIGN_SYSTEM.md §2.4). */
const STATUS: Record<string, Record<string, Entry>> = {
  consultation: {
    PENDING_PAYMENT: ["Awaiting payment", "warning"],
    SCHEDULED: ["Scheduled", "info"],
    IN_PROGRESS: ["In progress", "info"],
    COMPLETED: ["Completed", "success"],
    CANCELLED: ["Cancelled", "neutral"],
    NO_SHOW: ["Missed", "danger"],
  },
  payment: {
    INITIATED: ["Processing", "warning"],
    PENDING: ["Processing", "warning"],
    SUCCESS: ["Paid", "success"],
    FAILED: ["Failed", "danger"],
    REFUND_PENDING: ["Refund pending", "warning"],
    REFUNDED: ["Refunded", "neutral"],
  },
  refund: {
    PENDING: ["Refund pending", "warning"],
    PROCESSED: ["Refunded", "success"],
    FAILED: ["Refund failed", "danger"],
  },
  verification: {
    DRAFT: ["Draft", "neutral"],
    SUBMITTED: ["Under review", "warning"],
    APPROVED: ["Approved", "success"],
    REJECTED: ["Rejected", "danger"],
  },
  dispute: {
    OPEN: ["Open", "warning"],
    UNDER_REVIEW: ["Under review", "info"],
    WON: ["Won", "success"],
    LOST: ["Lost", "danger"],
    CLOSED: ["Closed", "neutral"],
  },
  ledger: {
    PENDING: ["Not paid out", "warning"],
    SETTLED: ["Paid out", "success"],
  },
  slot: {
    AVAILABLE: ["Open", "success"],
    HELD: ["Held for payment", "warning"],
    BOOKED: ["Booked", "info"],
    CANCELLED: ["Removed", "neutral"],
  },
  outcome: {
    SUCCESS: ["Success", "success"],
    FAILURE: ["Failure", "danger"],
  },
};

export type StatusKind = keyof typeof STATUS;

export function statusLabel(kind: StatusKind, status: string): string {
  return STATUS[kind]?.[status]?.[0] ?? status;
}

export function StatusBadge({
  kind,
  status,
  className,
}: {
  kind: StatusKind;
  status: string;
  className?: string;
}) {
  const [label, tone] = STATUS[kind]?.[status] ?? [status, "neutral" as const];
  const live = kind === "consultation" && status === "IN_PROGRESS";
  return (
    <Badge tone={tone} className={className}>
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full bg-current",
          live && "animate-pulse motion-reduce:animate-none",
        )}
      />
      {label}
    </Badge>
  );
}
