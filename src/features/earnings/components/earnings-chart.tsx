"use client";

import { useState } from "react";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { SeriesChart } from "@/components/shared/series-chart";
import { formatMoney } from "@/lib/format";
import {
  RANGES,
  compactRupees,
  rangeDates,
  type RangeKey,
} from "@/lib/time-series";
import { useEarningsSeries } from "../api";

const plural = (n: number) => (n === 1 ? "consultation" : "consultations");

/** Net earnings per day, week or month. */
export function EarningsChart() {
  const tz = useViewerTimeZone();
  const [range, setRange] = useState<RangeKey>("12w");
  const { from, to, interval } = rangeDates(range, tz);
  const q = useEarningsSeries(from, to, interval, tz);
  const buckets = q.data?.buckets;
  const totals = q.data?.totals;

  return (
    <SeriesChart
      title="Net earnings"
      summary={
        totals ? (
          <>
            <span className="font-semibold text-ink tabular">
              {formatMoney(totals.net)}
            </span>{" "}
            from {totals.consultations} {plural(totals.consultations)} in the
            last {RANGES[range].label}, after the platform fee and refunds.
          </>
        ) : (
          "After the platform fee and refunds."
        )
      }
      range={range}
      onRange={setRange}
      interval={interval}
      points={buckets?.map((b) => ({
        start: b.start,
        value: Number(b.net),
        detail: `${b.consultations} ${plural(b.consultations)}${Number(b.reversed) ? ` · ${formatMoney(b.reversed)} refunded` : ""}`,
      }))}
      valueLabel="net"
      formatValue={(v) => formatMoney(v)}
      formatAxis={compactRupees}
      columns={[
        {
          header: "Consultations",
          cell: (i) => buckets?.[i]?.consultations ?? 0,
        },
        {
          header: "Refunded",
          cell: (i) =>
            Number(buckets?.[i]?.reversed)
              ? formatMoney(buckets?.[i]?.reversed)
              : "—",
        },
      ]}
      empty={!!totals && totals.consultations === 0 && Number(totals.net) === 0}
      emptyTitle={`No earnings in the last ${RANGES[range].label}`}
      emptyText="Completed, paid consultations show up here."
      state={q}
    />
  );
}
