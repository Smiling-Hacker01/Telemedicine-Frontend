"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { browserApi, listOf, unwrapData, type Schema } from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type LedgerEntry = Schema<"LedgerEntry">;
export type Payout = Schema<"Payout">;
export type EarningsSeries = Schema<"EarningsSeries">;
import type { Interval } from "@/lib/time-series";

const root = [...rootKeys.payments, "earnings"] as const;

export function useEarningsSummary() {
  return useQuery({
    queryKey: [...root, "summary"],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/doctors/me/earnings/summary"),
        )
      ).earnings,
  });
}

export function useEarningsSeries(
  from: string,
  to: string,
  interval: Interval,
  timeZone: string,
) {
  return useQuery({
    queryKey: [...root, "series", from, to, interval, timeZone],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/doctors/me/earnings/timeseries", {
            params: { query: { from, to, interval, timeZone } },
          }),
        )
      ).series,
    placeholderData: keepPreviousData,
  });
}

export function useLedger(
  status: LedgerEntry["status"] | undefined,
  page: number,
) {
  return useQuery({
    queryKey: [...root, "ledger", status ?? "all", page],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/doctors/me/earnings", {
          params: { query: { page, limit: 20, ...(status ? { status } : {}) } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePayouts(page: number) {
  return useQuery({
    queryKey: [...root, "payouts", page],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/doctors/me/payouts", {
          params: { query: { page, limit: 10 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}
