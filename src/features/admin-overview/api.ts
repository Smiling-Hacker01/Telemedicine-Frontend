"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { browserApi, unwrapData, type Schema } from "@/lib/api";
import type { Interval } from "@/lib/time-series";

export type Dashboard = Schema<"Dashboard">;

const root = ["admin", "insight"] as const;

export function useDashboard() {
  return useQuery({
    queryKey: [...root, "dashboard"],
    queryFn: () => unwrapData(browserApi().GET("/api/v1/admin/analytics")),
    refetchInterval: 60_000,
  });
}

export function useRevenueSeries(
  from: string,
  to: string,
  interval: Interval,
  timeZone: string,
) {
  return useQuery({
    queryKey: [...root, "revenue", from, to, interval, timeZone],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/admin/analytics/timeseries", {
            params: { query: { from, to, interval, timeZone } },
          }),
        )
      ).series,
    placeholderData: keepPreviousData,
  });
}
