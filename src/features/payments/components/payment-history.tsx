"use client";

import { ReceiptIndianRupee } from "lucide-react";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { Money } from "@/components/shared/money";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import type { Schema } from "@/lib/api";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useMyPayments } from "../api";
import { InvoiceButton } from "./invoice-link";
import { titledDoctor } from "@/lib/format";

type Row = Schema<"PaymentRecord">;

export function PaymentHistory() {
  const url = useSearchParamsState();
  const list = useMyPayments(url.page);
  return (
    <Card className="p-2 sm:p-4">
      {list.isPending ? (
        <ListSkeleton rows={5} />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No payments yet"
          description="Payments for your consultations will be listed here."
        />
      ) : (
        <>
          <DataTable<Row>
            caption="Your payments"
            rows={list.data.items}
            rowKey={(r) => r.paymentId}
            columns={[
              {
                key: "doctor",
                header: "Consultation",
                cell: (r) => (
                  <Link
                    href={`/patient/appointments/${r.consultationId}`}
                    className="flex flex-col hover:underline"
                  >
                    <span className="font-medium text-ink">
                      {titledDoctor(r.doctor.name)}
                    </span>
                    <span className="font-mono text-caption text-ink-tertiary">
                      {r.bookingReference}
                    </span>
                  </Link>
                ),
              },
              {
                key: "date",
                header: "Paid on",
                cell: (r) => (
                  <DateTime value={r.paidAt ?? r.createdAt} style="date" />
                ),
              },
              {
                key: "amount",
                header: "Amount",
                align: "right",
                cell: (r) => <Money amount={r.amount} currency={r.currency} />,
              },
              {
                key: "refunded",
                header: "Refunded",
                align: "right",
                hideOnMobile: true,
                cell: (r) =>
                  Number(r.refundedAmount) > 0 ? (
                    <Money amount={r.refundedAmount} currency={r.currency} />
                  ) : (
                    "—"
                  ),
              },
              {
                key: "status",
                header: "Status",
                cell: (r) => <StatusBadge kind="payment" status={r.status} />,
              },
              {
                key: "invoice",
                header: "Invoice",
                cell: (r) =>
                  r.invoiceNumber ? (
                    <InvoiceButton consultationId={r.consultationId} />
                  ) : (
                    <span className="text-ink-tertiary">—</span>
                  ),
              },
            ]}
          />
          <Pagination
            meta={list.data.meta}
            onPage={(page) => url.set({ page })}
          />
        </>
      )}
    </Card>
  );
}
