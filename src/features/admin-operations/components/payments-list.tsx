"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MoreHorizontal, ReceiptIndianRupee } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import {
  ClearFilters,
  DateFilter,
  FilterBar,
  SelectFilter,
} from "@/components/shared/list-filters";
import { Money } from "@/components/shared/money";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { formatMoney, titledDoctor } from "@/lib/format";
import { applyApiErrors } from "@/lib/forms";
import { dayEndIso, dayStartIso } from "@/lib/time-series";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import {
  newIdempotencyKey,
  useAdminPayments,
  useRecordDispute,
  useRefund,
  type AdminPayment,
} from "../api";

const STATUSES = [
  "SUCCESS",
  "INITIATED",
  "PENDING",
  "FAILED",
  "REFUND_PENDING",
  "REFUNDED",
] as const;

/** Refunds sent to the provider and not settled yet, as the API counts them. */
export function refunding(p: Pick<AdminPayment, "funds">): number {
  return Number(p.funds.refunding);
}

/** Held back while a bank decides an open dispute. */
export function disputed(p: Pick<AdminPayment, "funds">): number {
  return Number(p.funds.disputed);
}

/**
 * What can still be refunded or disputed. The API works it out with the
 * rule its refund and dispute endpoints enforce, open disputes included.
 */
export function remaining(p: Pick<AdminPayment, "funds">): number {
  return Number(p.funds.available);
}

const amountField = z
  .string()
  .trim()
  .regex(
    /^\d{1,8}(\.\d{1,2})?$/,
    "Enter an amount in rupees, with at most 2 decimals.",
  )
  .refine((v) => Number(v) > 0, "Enter more than zero.");

function RefundDialog({
  payment,
  onClose,
}: {
  payment: AdminPayment;
  onClose: () => void;
}) {
  const key = useMemo(newIdempotencyKey, []);
  const refund = useRefund(payment.paymentId, key);
  const left = remaining(payment);
  const schema = z.object({
    amount: z
      .union([z.literal(""), amountField])
      .refine(
        (v) => !v || Number(v) <= left,
        `At most ${formatMoney(left)} is left to refund.`,
      ),
    reason: z.string().trim().min(10, "At least 10 characters.").max(500),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: "", reason: "" },
  });
  const { errors } = form.formState;
  const typed = form.watch("amount");
  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await refund.mutateAsync({
        reason: v.reason,
        ...(v.amount ? { amount: Number(v.amount) } : {}),
      });
      toast.success("Refund started. The patient is told when it lands.");
      onClose();
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, ["amount", "reason"]));
    }
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader
          title="Refund this payment?"
          description={`${payment.bookingReference} · paid ${formatMoney(payment.amount)}, ${formatMoney(left)} left to refund. The doctor's earning for it is reversed.`}
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field
            label="Amount (₹)"
            optional
            hint={`Leave empty to refund all ${formatMoney(left)}.`}
            error={errors.amount?.message}
          >
            {(c) => (
              <Input
                {...c}
                inputMode="decimal"
                placeholder={String(left)}
                className="w-48"
                {...form.register("amount")}
              />
            )}
          </Field>
          <Field
            label="Reason"
            hint="Kept in the audit log. At least 10 characters."
            error={errors.reason?.message}
          >
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={500}
                {...form.register("reason")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="submit" variant="danger" loading={refund.isPending}>
              Refund {formatMoney(typed ? Number(typed) || 0 : left)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DisputeDialog({
  payment,
  onClose,
}: {
  payment: AdminPayment;
  onClose: () => void;
}) {
  const key = useMemo(newIdempotencyKey, []);
  const record = useRecordDispute(payment.paymentId, key);
  const schema = z.object({
    amount: amountField.refine(
      (v) => Number(v) <= remaining(payment),
      `At most ${formatMoney(remaining(payment))}, the part not already refunded, being refunded or disputed.`,
    ),
    reason: z.string().trim().min(3, "At least 3 characters.").max(500),
    respondBy: z.string(),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: String(remaining(payment)),
      reason: "",
      respondBy: "",
    },
  });
  const { errors } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await record.mutateAsync({
        amount: Number(v.amount),
        reason: v.reason,
        ...(v.respondBy
          ? { respondBy: new Date(v.respondBy).toISOString() }
          : {}),
      });
      toast.success("Dispute recorded.");
      onClose();
    } catch (e) {
      setFormError(
        applyApiErrors(e, form.setError, ["amount", "reason", "respondBy"]),
      );
    }
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader
          title="Record a dispute"
          description={`A chargeback the bank or payment provider raised on ${payment.bookingReference}.`}
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field label="Disputed amount (₹)" error={errors.amount?.message}>
            {(c) => (
              <Input
                {...c}
                inputMode="decimal"
                className="w-48"
                {...form.register("amount")}
              />
            )}
          </Field>
          <Field label="Reason given" error={errors.reason?.message}>
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={500}
                {...form.register("reason")}
              />
            )}
          </Field>
          <Field label="Respond by" optional error={errors.respondBy?.message}>
            {(c) => (
              <Input
                {...c}
                type="datetime-local"
                className="w-64"
                {...form.register("respondBy")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="submit" loading={record.isPending}>
              Record dispute
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PaymentActions({ payment }: { payment: AdminPayment }) {
  const [open, setOpen] = useState<"refund" | "dispute" | null>(null);
  const refundable =
    (payment.status === "SUCCESS" || payment.status === "REFUND_PENDING") &&
    remaining(payment) > 0;
  const disputable =
    (payment.status === "SUCCESS" || payment.status === "REFUND_PENDING") &&
    remaining(payment) > 0;
  if (!refundable && !disputable) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${payment.bookingReference}`}
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {refundable ? (
            <DropdownMenuItem tone="danger" onSelect={() => setOpen("refund")}>
              Refund
            </DropdownMenuItem>
          ) : null}
          {disputable ? (
            <DropdownMenuItem onSelect={() => setOpen("dispute")}>
              Record a dispute
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {open === "refund" ? (
        <RefundDialog payment={payment} onClose={() => setOpen(null)} />
      ) : null}
      {open === "dispute" ? (
        <DisputeDialog payment={payment} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

const columns: Column<AdminPayment>[] = [
  {
    key: "reference",
    header: "Booking",
    cell: (p) => (
      <div className="flex flex-col">
        <span className="font-mono text-caption text-ink">
          {p.bookingReference}
        </span>
        <span className="text-caption text-ink-secondary">
          {titledDoctor(p.doctor.name)}
        </span>
      </div>
    ),
  },
  {
    key: "date",
    header: "Paid",
    hideOnMobile: true,
    cell: (p) => (p.paidAt ? <DateTime value={p.paidAt} /> : "—"),
  },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    cell: (p) => (
      <div className="flex flex-col items-end">
        <Money
          amount={p.amount}
          currency={p.currency}
          className="font-medium"
        />
        {Number(p.refundedAmount) > 0 ? (
          <span className="text-caption text-ink-secondary tabular">
            {formatMoney(p.refundedAmount)} refunded
          </span>
        ) : null}
        {refunding(p) > 0 ? (
          <span className="text-caption text-warning tabular">
            {formatMoney(refunding(p))} refund in progress
          </span>
        ) : null}
        {disputed(p) > 0 ? (
          <span className="text-caption text-warning tabular">
            {formatMoney(disputed(p))} held by a dispute
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "provider",
    header: "Provider",
    hideOnMobile: true,
    cell: (p) => (
      <div className="flex flex-col">
        <span className="capitalize">{p.provider.toLowerCase()}</span>
        {p.transactionId ? (
          <span className="max-w-40 truncate font-mono text-caption text-ink-tertiary">
            {p.transactionId}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (p) => (
      <div className="flex flex-col gap-0.5">
        <StatusBadge kind="payment" status={p.status} />
        {p.failureReason ? (
          <span className="text-caption text-danger">{p.failureReason}</span>
        ) : null}
      </div>
    ),
  },
  {
    key: "actions",
    header: "Actions",
    align: "right",
    cell: (p) => <PaymentActions payment={p} />,
  },
];

/** Every payment, with refunds and disputes. */
export function PaymentsList() {
  const url = useSearchParamsState();
  const q = useAdminPayments({
    status: url.get("status") as AdminPayment["status"] | undefined,
    doctorId: url.get("doctorId"),
    patientId: url.get("patientId"),
    from: dayStartIso(url.get("from")),
    to: dayEndIso(url.get("to")),
    page: url.page,
  });
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SelectFilter
          param="status"
          label="Status"
          options={STATUSES.map(
            (s) =>
              [
                s,
                s === "INITIATED"
                  ? "Started, not paid"
                  : statusLabel("payment", s),
              ] as const,
          )}
        />
        <DateFilter param="from" label="From" />
        <DateFilter param="to" label="To" />
        <ClearFilters
          params={["status", "from", "to", "doctorId", "patientId"]}
        />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No payments match"
          description="Try other dates or clear the filters."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={q.data.items}
            rowKey={(p) => p.paymentId}
            caption="Payments"
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
    </div>
  );
}
