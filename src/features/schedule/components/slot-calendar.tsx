"use client";

import { CalendarPlus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useViewerTimeZone } from "@/components/shared/date-time";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Notice,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toaster";
import { formatDate, zoneLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOwnSlots, useRemoveSlot, type Slot } from "../api";
import { calendarDays, slotsByDay } from "../rules";
import { AddTimesDialog } from "./add-times-dialog";

/** The next two weeks of the doctor's times: open, held for payment and booked. */
export function SlotCalendar({
  doctorId,
  verified,
}: {
  doctorId: string;
  verified: boolean;
}) {
  const tz = useViewerTimeZone();
  const days = calendarDays(tz);
  const first = days[0]!;
  const last = days[days.length - 1]!;
  const q = useOwnSlots(doctorId, first, last, tz);
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const grouped = slotsByDay(q.data ?? [], tz);
  // Until the doctor picks a day, show the first one that has times.
  const day =
    chosen && days.includes(chosen)
      ? chosen
      : (days.find((d) => grouped.has(d)) ?? first);
  const today = grouped.get(day) ?? [];

  return (
    <div className="flex flex-col gap-4">
      {!verified ? (
        <Notice
          tone="warning"
          title="Times you add are saved, but stay hidden for now"
        >
          Patients see your open times, and they appear here, once your
          registration is verified.{" "}
          <Link href="/doctor/profile" className="font-medium underline">
            Verify your registration
          </Link>
        </Notice>
      ) : null}
      <Card>
        <CardHeader className="flex-wrap items-center gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Next two weeks</CardTitle>
            <p className="text-caption text-ink-tertiary">
              Times are in {zoneLabel(tz)} ({tz}).
            </p>
          </div>
          <Button onClick={() => setAdding(true)}>
            <CalendarPlus aria-hidden />
            Add times
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div
            className="flex [scrollbar-width:thin] gap-2 overflow-x-auto pb-1"
            role="radiogroup"
            aria-label="Day"
          >
            {days.map((d) => {
              const list = grouped.get(d) ?? [];
              const open = list.filter((s) => s.status === "AVAILABLE").length;
              const booked = list.length - open;
              const date = new Date(`${d}T12:00:00Z`);
              const selected = d === day;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setChosen(d)}
                  aria-label={`${formatDate(date, "weekday", "UTC")}: ${open} open, ${booked} booked`}
                  className={cn(
                    "flex w-[4.25rem] shrink-0 flex-col items-center gap-0.5 rounded-control border py-2 transition-colors",
                    selected
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border bg-surface text-ink hover:border-border-strong",
                  )}
                >
                  <span className="text-caption">
                    {new Intl.DateTimeFormat("en-IN", {
                      weekday: "short",
                      timeZone: "UTC",
                    }).format(date)}
                  </span>
                  <span className="text-subtitle font-semibold tabular">
                    {d.slice(8)}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] tabular",
                      selected ? "text-white/85" : "text-ink-tertiary",
                    )}
                  >
                    {list.length ? `${open} open` : "—"}
                  </span>
                </button>
              );
            })}
          </div>
          <section aria-labelledby="slot-day" className="flex flex-col gap-3">
            <h3 id="slot-day" className="text-subtitle font-semibold text-ink">
              {formatDate(new Date(`${day}T12:00:00Z`), "weekday", "UTC")}
            </h3>
            {q.isPending ? (
              <ListSkeleton rows={3} />
            ) : q.isError ? (
              <ErrorState error={q.error} onRetry={() => q.refetch()} />
            ) : today.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title="No times on this day"
                description="Add times for patients to book, or set weekly hours to open them automatically."
                action={
                  <Button variant="secondary" onClick={() => setAdding(true)}>
                    Add times
                  </Button>
                }
                className="py-8"
              />
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {today.map((s) => (
                  <SlotItem key={s.id} slot={s} timeZone={tz} />
                ))}
              </ul>
            )}
          </section>
        </CardContent>
      </Card>
      {adding ? (
        <AddTimesDialog
          open={adding}
          onOpenChange={setAdding}
          initialDate={day}
        />
      ) : null}
    </div>
  );
}

function SlotItem({ slot, timeZone }: { slot: Slot; timeZone: string }) {
  const remove = useRemoveSlot();
  const [confirming, setConfirming] = useState(false);
  const range = `${formatDate(slot.startTime, "time", timeZone)} – ${formatDate(slot.endTime, "time", timeZone)}`;
  const past = new Date(slot.startTime).getTime() <= Date.now();
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-control border border-border bg-surface py-2 pr-2 pl-3",
        past && "opacity-60",
      )}
    >
      <span className="flex-1 text-body-sm font-medium text-ink tabular">
        {range}
      </span>
      <StatusBadge kind="slot" status={slot.status} />
      {slot.status === "AVAILABLE" && !past ? (
        <>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${range}`}
            onClick={() => setConfirming(true)}
          >
            <Trash2 aria-hidden />
          </Button>
          <ConfirmDialog
            open={confirming}
            onOpenChange={setConfirming}
            title="Remove this time?"
            description={`Patients won't be able to book ${range}. Weekly hours won't reopen it.`}
            confirmLabel="Remove time"
            tone="danger"
            onConfirm={async () => {
              await remove.mutateAsync(slot.id);
              toast.success("Time removed.");
            }}
          />
        </>
      ) : (
        <span className="size-8" aria-hidden />
      )}
    </li>
  );
}
