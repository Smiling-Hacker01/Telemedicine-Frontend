"use client";

import Link from "next/link";
import { useState } from "react";
import { DateTime, useViewerTimeZone } from "@/components/shared/date-time";
import { SeriesChart } from "@/components/shared/series-chart";
import { Stat } from "@/components/shared/stat";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { doctorName, formatMoney, fullName } from "@/lib/format";
import {
  RANGES,
  compactRupees,
  rangeDates,
  type RangeKey,
} from "@/lib/time-series";
import { useDashboard, useRevenueSeries, type Dashboard } from "../api";

const STATUS_ORDER = [
  "PENDING_PAYMENT",
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

/** The API sends the completion rate as a percentage string, e.g. "50.00%". */
/** The API's completion rate, a percentage such as "6.25", rounded for display. */
export function percent(value: string): string {
  if (!/^\d+(\.\d+)?$/.test(value)) return "—";
  const n = Number(value);
  return `${n.toFixed(n > 0 && n < 10 ? 1 : 0)}%`;
}

function Figures({ d }: { d: Dashboard["overview"] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat
        label="Revenue collected"
        value={formatMoney(d.totalRevenue)}
        hint={`${d.totalSuccessfulTransactions} successful payments`}
      />
      <Stat
        label="Consultations"
        value={d.totalConsultations.toLocaleString("en-IN")}
        hint={`${percent(d.completionRate)} completed`}
      />
      <Stat
        label="Doctors"
        value={d.totalDoctors.toLocaleString("en-IN")}
        hint={`${d.verifiedDoctors} verified`}
      />
      <Stat label="Patients" value={d.totalPatients.toLocaleString("en-IN")} />
    </dl>
  );
}

/** Consultations by status: a short bar list, one hue, values beside each bar. */
function Breakdown({ counts }: { counts: Dashboard["consultationBreakdown"] }) {
  const rows = STATUS_ORDER.map((s) => [s, counts[s] ?? 0] as const);
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Consultations by status</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {rows.map(([status, n]) => (
            <li
              key={status}
              className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3"
            >
              <span className="text-body-sm text-ink-secondary">
                {statusLabel("consultation", status)}
              </span>
              <span className="h-3">
                <span
                  className="block h-3 rounded-r-[4px] bg-chart-1"
                  style={{ width: `${(n / max) * 100}%` }}
                />
              </span>
              <span className="text-right text-body-sm font-medium text-ink tabular">
                {n.toLocaleString("en-IN")}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function Revenue() {
  const tz = useViewerTimeZone();
  const [range, setRange] = useState<RangeKey>("12w");
  const { from, to, interval } = rangeDates(range, tz);
  const q = useRevenueSeries(from, to, interval, tz);
  const buckets = q.data?.buckets;
  const totals = q.data?.totals;
  return (
    <SeriesChart
      title="Net revenue"
      summary={
        totals ? (
          <>
            <span className="font-semibold text-ink tabular">
              {formatMoney(totals.netRevenue)}
            </span>{" "}
            in the last {RANGES[range].label}: {formatMoney(totals.gross)}{" "}
            collected, less {formatMoney(totals.refunded)} refunded and{" "}
            {formatMoney(totals.disputesLost)} lost to disputes.
          </>
        ) : (
          "Payments collected, less refunds and lost disputes."
        )
      }
      range={range}
      onRange={setRange}
      interval={interval}
      points={buckets?.map((b) => ({
        start: b.start,
        value: Number(b.netRevenue),
        detail: `${b.payments} payments · ${b.bookings} bookings`,
      }))}
      valueLabel="net"
      formatValue={(v) => formatMoney(v)}
      formatAxis={compactRupees}
      columns={[
        { header: "Bookings", cell: (i) => buckets?.[i]?.bookings ?? 0 },
        {
          header: "Collected",
          cell: (i) => formatMoney(buckets?.[i]?.gross),
        },
        {
          header: "Refunded",
          cell: (i) =>
            Number(buckets?.[i]?.refunded)
              ? formatMoney(buckets?.[i]?.refunded)
              : "—",
        },
      ]}
      empty={!!totals && totals.payments === 0 && Number(totals.gross) === 0}
      emptyTitle={`No payments in the last ${RANGES[range].label}`}
      emptyText="Revenue appears as patients pay for consultations."
      state={q}
    />
  );
}

function Recent({ rows }: { rows: Dashboard["recentBookings"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Latest bookings</CardTitle>
        <Button asChild variant="link" size="sm" className="h-auto px-0">
          <Link href="/admin/appointments">All appointments</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-body-sm text-ink-secondary">No bookings yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {rows.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-ink">
                    {fullName(c.patient, "Patient")}{" "}
                    <span className="font-normal text-ink-tertiary">with</span>{" "}
                    {doctorName(c.doctor)}
                  </span>
                  <span className="text-caption text-ink-secondary">
                    <DateTime value={c.scheduledStartTime} /> ·{" "}
                    <span className="font-mono">{c.bookingReference}</span>
                  </span>
                </div>
                <StatusBadge kind="consultation" status={c.status} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** The admin's first screen: totals, revenue over time and the latest bookings. */
export function AdminOverview() {
  const q = useDashboard();
  return (
    <div className="flex flex-col gap-5">
      {q.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Figures d={q.data.overview} />
      )}
      <Revenue />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start">
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.data ? (
          <Breakdown counts={q.data.consultationBreakdown} />
        ) : null}
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.data ? (
          <Recent rows={q.data.recentBookings} />
        ) : null}
      </div>
    </div>
  );
}
