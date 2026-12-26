"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useMyAppointments, type ConsultationStatus } from "../api";
import { AppointmentRow } from "./appointment-row";
import { FilterTabs } from "@/components/shared/filter-tabs";

const TABS: Array<{
  value: string;
  label: string;
  status?: ConsultationStatus;
}> = [
  { value: "scheduled", label: "Upcoming", status: "SCHEDULED" },
  { value: "unpaid", label: "Awaiting payment", status: "PENDING_PAYMENT" },
  { value: "live", label: "In progress", status: "IN_PROGRESS" },
  { value: "completed", label: "Completed", status: "COMPLETED" },
  { value: "cancelled", label: "Cancelled", status: "CANCELLED" },
  { value: "missed", label: "Missed", status: "NO_SHOW" },
  { value: "all", label: "All" },
];

/** Upcoming lists read best soonest first; the API gives a patient newest first. Re-sorted only when one page holds them all. */
function ordered<T extends { scheduledStartTime: string }>(
  items: T[],
  viewer: string,
  status: string | undefined,
  pages: number,
): T[] {
  const upcoming =
    status === "SCHEDULED" ||
    status === "PENDING_PAYMENT" ||
    status === "IN_PROGRESS";
  if (viewer !== "PATIENT" || !upcoming || pages > 1) return items;
  return [...items].sort((a, b) =>
    a.scheduledStartTime.localeCompare(b.scheduledStartTime),
  );
}

export function AppointmentList({ viewer }: { viewer: "PATIENT" | "DOCTOR" }) {
  const url = useSearchParamsState();
  const tab = TABS.find((t) => t.value === url.get("tab")) ?? TABS[0]!;
  const list = useMyAppointments(tab.status, url.page);
  const base =
    viewer === "PATIENT" ? "/patient/appointments" : "/doctor/appointments";

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs
        label="Filter by status"
        value={tab.value}
        options={TABS}
        onChange={(v) => url.set({ tab: v === "scheduled" ? null : v })}
      />
      <Card className="p-1 sm:p-2">
        {list.isPending ? (
          <ListSkeleton rows={5} className="p-2" />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={`No ${tab.value === "all" ? "" : tab.label.toLowerCase() + " "}appointments`}
            description={
              viewer === "PATIENT"
                ? "When you book a consultation, it appears here."
                : "Bookings from patients appear here."
            }
            action={
              viewer === "PATIENT" ? (
                <Button asChild>
                  <Link href="/doctors">Find a doctor</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="px-1 pb-2">
            <ul className="divide-y divide-border">
              {ordered(
                list.data.items,
                viewer,
                tab.status,
                list.data.meta.totalPages,
              ).map((c) => (
                <AppointmentRow
                  key={c.id}
                  c={c}
                  viewer={viewer}
                  href={`${base}/${c.id}`}
                />
              ))}
            </ul>
            <div className="px-3">
              <Pagination
                meta={list.data.meta}
                onPage={(page) => url.set({ page })}
              />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
