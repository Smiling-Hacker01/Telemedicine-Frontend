"use client";

import { Receipt, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { Pagination } from "@/components/shared/pagination";
import { Stat } from "@/components/shared/stat";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import {
  useEarningsSummary,
  useLedger,
  usePayouts,
  type LedgerEntry,
  type Payout,
} from "../api";
import { EarningsChart } from "./earnings-chart";
import { FilterTabs } from "@/components/shared/filter-tabs";

function Summary() {
  const q = useEarningsSummary();
  if (q.isPending) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const e = q.data;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <Stat
        label="Earned so far"
        value={formatMoney(e.total, e.currency)}
        hint={`After the ${Number(e.platformFeePercent)}% platform fee`}
      />
      <Stat
        label="Waiting for payout"
        value={formatMoney(e.pending, e.currency)}
        hint="Paid out in the next payout run"
      />
      <Stat label="Paid out" value={formatMoney(e.settled, e.currency)} />
    </dl>
  );
}

const ledgerColumns: Column<LedgerEntry>[] = [
  {
    key: "consultation",
    header: "Consultation",
    cell: (r) => (
      <Link
        href={`/doctor/appointments/${r.consultationId}`}
        className="flex flex-col hover:underline"
      >
        <span className="font-medium text-ink">
          <DateTime value={r.scheduledStartTime} />
        </span>
        <span className="font-mono text-caption text-ink-tertiary">
          {r.bookingReference}
        </span>
      </Link>
    ),
  },
  {
    key: "type",
    header: "Type",
    cell: (r) =>
      r.type === "REVERSAL" ? (
        <Badge tone="danger">Refund</Badge>
      ) : (
        <Badge tone="neutral">Earning</Badge>
      ),
  },
  {
    key: "gross",
    header: "Fee paid",
    align: "right",
    hideOnMobile: true,
    cell: (r) => <span className="tabular">{formatMoney(r.grossAmount)}</span>,
  },
  {
    key: "platform",
    header: "Platform fee",
    align: "right",
    hideOnMobile: true,
    cell: (r) => <span className="tabular">{formatMoney(r.platformFee)}</span>,
  },
  {
    key: "net",
    header: "You receive",
    align: "right",
    cell: (r) => (
      <span className="font-medium tabular">{formatMoney(r.netAmount)}</span>
    ),
  },
  {
    key: "status",
    header: "Payout",
    cell: (r) => (
      <div className="flex flex-col gap-0.5">
        <StatusBadge kind="ledger" status={r.status} />
        {r.payout ? (
          <span className="font-mono text-caption text-ink-tertiary">
            {r.payout.reference}
          </span>
        ) : null}
      </div>
    ),
  },
];

const LEDGER_TABS = [
  ["all", "All"],
  ["PENDING", "Not paid out"],
  ["SETTLED", "Paid out"],
] as const;

function Ledger() {
  const [tab, setTab] = useState<(typeof LEDGER_TABS)[number][0]>("all");
  const [page, setPage] = useState(1);
  const q = useLedger(tab === "all" ? undefined : tab, page);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Earnings by consultation</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FilterTabs
          label="Filter by payout"
          value={tab}
          options={LEDGER_TABS.map(([v, l]) => ({ value: v, label: l }))}
          onChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.items.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Nothing here yet"
            description="Each completed, paid consultation adds an entry."
            className="py-8"
          />
        ) : (
          <>
            <DataTable
              columns={ledgerColumns}
              rows={q.data.items}
              rowKey={(r) => r.id}
              caption="Earnings by consultation"
            />
            <Pagination meta={q.data.meta} onPage={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

const payoutColumns: Column<Payout>[] = [
  {
    key: "date",
    header: "Paid",
    cell: (p) => <DateTime value={p.createdAt} style="date" />,
  },
  {
    key: "reference",
    header: "Reference",
    cell: (p) => <span className="font-mono text-body-sm">{p.reference}</span>,
  },
  {
    key: "entries",
    header: "Consultations",
    align: "right",
    cell: (p) => <span className="tabular">{p.entryCount}</span>,
  },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    cell: (p) => (
      <span className="font-medium tabular">{formatMoney(p.amount)}</span>
    ),
  },
];

function Payouts() {
  const [page, setPage] = useState(1);
  const q = usePayouts(page);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payouts</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {q.isPending ? (
          <ListSkeleton rows={3} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.items.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No payouts yet"
            description="Payouts appear here once our team sends them."
            className="py-8"
          />
        ) : (
          <>
            <DataTable
              columns={payoutColumns}
              rows={q.data.items}
              rowKey={(p) => p.id}
              caption="Payouts"
            />
            <Pagination meta={q.data.meta} onPage={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** The doctor's money: totals, the trend, every entry and every payout. */
export function EarningsOverview() {
  return (
    <div className="flex flex-col gap-5">
      <Summary />
      <EarningsChart />
      <Ledger />
      <Payouts />
    </div>
  );
}
