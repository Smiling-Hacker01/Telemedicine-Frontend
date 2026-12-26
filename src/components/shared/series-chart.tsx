"use client";

import { useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import {
  RANGES,
  bucketLabel,
  type Interval,
  type RangeKey,
} from "@/lib/time-series";
import { cn } from "@/lib/utils";

export interface SeriesPoint {
  /** The bucket's first day (YYYY-MM-DD). */
  start: string;
  value: number;
  /** One line under the value in the tooltip, such as "4 consultations". */
  detail?: string;
}

export interface SeriesColumn {
  header: string;
  cell: (index: number) => ReactNode;
}

interface SeriesChartProps {
  title: string;
  /** One sentence with the period's total, shown under the title. */
  summary: ReactNode;
  range: RangeKey;
  onRange: (range: RangeKey) => void;
  interval: Interval;
  points: SeriesPoint[] | undefined;
  /** What the plotted value is called in the tooltip and table ("net"). */
  valueLabel: string;
  formatValue: (value: number) => string;
  formatAxis: (value: number) => string;
  /** Extra table columns before the value column. */
  columns?: SeriesColumn[];
  empty: boolean;
  emptyTitle: string;
  emptyText: string;
  state: {
    isPending: boolean;
    isError: boolean;
    isFetching: boolean;
    error: unknown;
    refetch: () => unknown;
  };
}

const intervalWord = { day: "Day", week: "Week", month: "Month" } as const;

/**
 * One measure over time: columns from a zero baseline in a single validated
 * hue, a hover tooltip, and a table view of the same numbers.
 */
export function SeriesChart({
  title,
  summary,
  range,
  onRange,
  interval,
  points,
  valueLabel,
  formatValue,
  formatAxis,
  columns = [],
  empty,
  emptyTitle,
  emptyText,
  state,
}: SeriesChartProps) {
  const [asTable, setAsTable] = useState(false);
  const data = points ?? [];

  return (
    <Card>
      <CardHeader className="flex-wrap items-center gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          <p className="text-body-sm text-ink-secondary">{summary}</p>
        </div>
        <div
          className="flex rounded-control border border-border p-0.5"
          role="radiogroup"
          aria-label="Period"
        >
          {(Object.keys(RANGES) as RangeKey[]).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={range === k}
              onClick={() => onRange(k)}
              className={cn(
                "h-8 rounded-[4px] px-3 text-body-sm font-medium",
                range === k
                  ? "bg-primary-tint text-primary"
                  : "text-ink-secondary hover:text-ink",
              )}
            >
              {RANGES[k].label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {state.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : state.isError ? (
          <ErrorState error={state.error} onRetry={() => state.refetch()} />
        ) : empty ? (
          <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-control bg-surface-muted/60 px-4 text-center">
            <p className="font-medium text-ink">{emptyTitle}</p>
            <p className="text-body-sm text-ink-secondary">{emptyText}</p>
          </div>
        ) : asTable ? (
          <div className="max-h-80 overflow-y-auto">
            <Table>
              <caption className="sr-only">
                {title} by {interval}
              </caption>
              <THead>
                <TR>
                  <TH>{intervalWord[interval]}</TH>
                  {columns.map((c) => (
                    <TH key={c.header} className="text-right">
                      {c.header}
                    </TH>
                  ))}
                  <TH className="text-right capitalize">{valueLabel}</TH>
                </TR>
              </THead>
              <tbody>
                {data.map((p, i) => (
                  <TR key={p.start}>
                    <TD>{bucketLabel(p.start, interval, true)}</TD>
                    {columns.map((c) => (
                      <TD key={c.header} className="text-right tabular">
                        {c.cell(i)}
                      </TD>
                    ))}
                    <TD className="text-right font-medium tabular">
                      {formatValue(p.value)}
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          </div>
        ) : (
          <div
            className={cn(
              "h-64 w-full",
              state.isFetching && "opacity-70 transition-opacity",
            )}
          >
            {/* The summary above and the table view carry the numbers for assistive technology. */}
            <ResponsiveContainer width="100%" height="100%" aria-hidden>
              <BarChart
                data={data}
                // Hidden from assistive technology (see above), so not focusable either.
                accessibilityLayer={false}
                margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                barCategoryGap="20%"
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--color-chart-grid)"
                  strokeWidth={1}
                />
                <XAxis
                  dataKey="start"
                  tickFormatter={(s: string) => bucketLabel(s, interval)}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                  tick={{ fill: "var(--color-ink-tertiary)", fontSize: 12 }}
                  interval="preserveStartEnd"
                  minTickGap={16}
                />
                <YAxis
                  tickFormatter={formatAxis}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--color-ink-tertiary)", fontSize: 12 }}
                  width={56}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--color-surface-muted)" }}
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    const p = active
                      ? (payload?.[0]?.payload as SeriesPoint | undefined)
                      : undefined;
                    if (!p) return null;
                    return (
                      <div className="rounded-control border border-border bg-surface px-3 py-2 text-body-sm shadow-overlay">
                        <p className="font-medium text-ink">
                          {bucketLabel(p.start, interval, true)}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-ink">
                          <span
                            className="size-2.5 rounded-[2px] bg-chart-1"
                            aria-hidden
                          />
                          <span className="font-semibold tabular">
                            {formatValue(p.value)}
                          </span>
                          <span className="text-ink-secondary">
                            {valueLabel}
                          </span>
                        </p>
                        {p.detail ? (
                          <p className="text-caption text-ink-secondary tabular">
                            {p.detail}
                          </p>
                        ) : null}
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="var(--color-chart-1)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {empty || state.isPending || state.isError ? null : (
          <Button
            variant="link"
            size="sm"
            className="self-start px-0"
            onClick={() => setAsTable((t) => !t)}
            aria-pressed={asTable}
          >
            {asTable ? "Show as chart" : "Show as table"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
