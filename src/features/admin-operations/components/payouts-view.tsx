"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Money } from "@/components/shared/money";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { isApiError } from "@/lib/api";
import { doctorName, formatMoney } from "@/lib/format";
import { applyApiErrors } from "@/lib/forms";
import {
  newIdempotencyKey,
  useBalances,
  usePayoutHistory,
  useRecordPayout,
  type DoctorBalance,
  type Payout,
} from "../api";

const schema = z.object({
  reference: z
    .string()
    .trim()
    .min(4, "Enter the bank or transfer reference (at least 4 characters).")
    .max(100),
});

function PayoutDialog({
  balance,
  onClose,
}: {
  balance: DoctorBalance;
  onClose: () => void;
}) {
  const key = useMemo(newIdempotencyKey, []);
  const record = useRecordPayout(key);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { reference: "" },
  });
  const { errors } = form.formState;
  const name = doctorName(balance);
  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await record.mutateAsync({
        doctorId: balance.doctorId,
        amount: Number(balance.owed),
        reference: v.reference,
      });
      toast.success(`Payout to ${name} recorded.`);
      onClose();
    } catch (e) {
      if (isApiError(e) && e.errorCode === "PAYOUT_MISMATCH") {
        setFormError(
          "What this doctor is owed changed while you were here. Close this, check the new amount and try again.",
        );
        return;
      }
      setFormError(applyApiErrors(e, form.setError, ["reference"]));
    }
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader
          title={`Record payout to ${name}`}
          description="Record a transfer you have already made. It settles every unpaid earning, so the amount must match what is owed."
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 rounded-control bg-surface-muted/70 p-3 text-body-sm">
            <dt className="text-ink-tertiary">Amount</dt>
            <dd className="font-semibold text-ink tabular">
              {formatMoney(balance.owed)}
            </dd>
            <dt className="text-ink-tertiary">Covers</dt>
            <dd className="text-ink tabular">
              {balance.entryCount}{" "}
              {balance.entryCount === 1 ? "earning entry" : "earning entries"}
            </dd>
          </dl>
          <Field
            label="Transfer reference"
            hint="The UTR or reference from your bank."
            error={errors.reference?.message}
          >
            {(c) => (
              <Input
                {...c}
                autoComplete="off"
                maxLength={100}
                className="font-mono"
                {...form.register("reference")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="submit" loading={record.isPending}>
              Record payout of {formatMoney(balance.owed)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Balances() {
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<DoctorBalance | null>(null);
  const q = useBalances(page);
  const columns: Column<DoctorBalance>[] = [
    { key: "doctor", header: "Doctor", cell: (b) => doctorName(b) },
    {
      key: "entries",
      header: "Unpaid entries",
      align: "right",
      cell: (b) => <span className="tabular">{b.entryCount}</span>,
    },
    {
      key: "owed",
      header: "Owed",
      align: "right",
      cell: (b) => <Money amount={b.owed} className="font-semibold" />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      cell: (b) =>
        Number(b.owed) > 0 ? (
          <Button size="sm" onClick={() => setPaying(b)}>
            Record payout
          </Button>
        ) : (
          <span className="text-caption text-ink-tertiary">Nothing to pay</span>
        ),
    },
  ];
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Owed to doctors</CardTitle>
          <p className="text-body-sm text-ink-secondary">
            Earnings from completed consultations that haven&apos;t been paid
            out yet.
          </p>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.items.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Nobody is owed anything"
            description="Earnings appear here after paid consultations are completed."
            className="py-8"
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={q.data.items}
              rowKey={(b) => b.doctorId}
              caption="Owed to doctors"
            />
            <Pagination meta={q.data.meta} onPage={setPage} />
          </>
        )}
      </CardContent>
      {paying ? (
        <PayoutDialog balance={paying} onClose={() => setPaying(null)} />
      ) : null}
    </Card>
  );
}

const historyColumns: Column<Payout>[] = [
  {
    key: "date",
    header: "Recorded",
    cell: (p) => <DateTime value={p.createdAt} />,
  },
  {
    key: "reference",
    header: "Reference",
    cell: (p) => <span className="font-mono text-body-sm">{p.reference}</span>,
  },
  {
    key: "entries",
    header: "Entries",
    align: "right",
    hideOnMobile: true,
    cell: (p) => <span className="tabular">{p.entryCount}</span>,
  },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    cell: (p) => <Money amount={p.amount} className="font-medium" />,
  },
];

function History() {
  const [page, setPage] = useState(1);
  const q = usePayoutHistory(page);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payouts recorded</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {q.isPending ? (
          <ListSkeleton rows={3} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.items.length === 0 ? (
          <EmptyState
            icon={Banknote}
            title="No payouts yet"
            description="Each payout you record appears here."
            className="py-8"
          />
        ) : (
          <>
            <DataTable
              columns={historyColumns}
              rows={q.data.items}
              rowKey={(p) => p.id}
              caption="Payouts recorded"
            />
            <Pagination meta={q.data.meta} onPage={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** What doctors are owed, recording transfers, and the payout history. */
export function PayoutsView() {
  return (
    <div className="flex flex-col gap-5">
      <Balances />
      <History />
    </div>
  );
}
