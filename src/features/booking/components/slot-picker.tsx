"use client";

import { CalendarX2, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, zoneLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAvailableSlots } from "../api";
import { dayRange, groupSlots, type SlotLike } from "../slots";

const DAYS = 14;

interface SlotPickerProps {
  doctorId: string;
  value: string | null;
  onChange: (slot: SlotLike) => void;
  /** A slot to leave out (the current one, when rescheduling). */
  excludeId?: string;
}

/** Fourteen days of open times, grouped by part of day, in the viewer's time zone. */
export function SlotPicker({
  doctorId,
  value,
  onChange,
  excludeId,
}: SlotPickerProps) {
  const tz = useViewerTimeZone();
  const days = useMemo(() => dayRange(tz, DAYS), [tz]);
  const slots = useAvailableSlots(doctorId, days[0]!, days[DAYS - 1]!, tz);
  const grouped = useMemo(
    () =>
      groupSlots(
        (slots.data?.items ?? []).filter((s) => s.id !== excludeId),
        tz,
      ),
    [slots.data, tz, excludeId],
  );
  const firstOpen = days.find((d) => grouped.has(d)) ?? days[0]!;
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const day = chosenDay && days.includes(chosenDay) ? chosenDay : firstOpen;
  const strip = useRef<HTMLDivElement>(null);

  if (slots.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        aria-busy="true"
        aria-label="Loading open times"
      >
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-16 shrink-0" />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-20" />
          ))}
        </div>
      </div>
    );
  }
  if (slots.isError)
    return (
      <ErrorState
        error={slots.error}
        onRetry={() => slots.refetch()}
        title="Open times didn't load"
      />
    );
  if (grouped.size === 0) {
    return (
      <EmptyState
        icon={CalendarX2}
        title="No open times in the next two weeks"
        description="The doctor hasn't opened any times yet. Check again later or choose another doctor."
        className="py-8"
      />
    );
  }

  const parts = grouped.get(day);
  const scroll = (dir: 1 | -1) =>
    strip.current?.scrollBy({ left: dir * 240, behavior: "smooth" });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => scroll(-1)}
          aria-label="Earlier days"
          className="max-sm:hidden"
        >
          <ChevronLeft aria-hidden />
        </Button>
        <div
          ref={strip}
          className="flex flex-1 [scrollbar-width:thin] gap-2 overflow-x-auto scroll-smooth pb-1"
          role="radiogroup"
          aria-label="Day"
        >
          {days.map((d) => {
            const count = [...(grouped.get(d)?.values() ?? [])].reduce(
              (n, list) => n + list.length,
              0,
            );
            const date = new Date(`${d}T12:00:00Z`);
            const selected = d === day;
            return (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={count === 0}
                onClick={() => setChosenDay(d)}
                aria-label={`${formatDate(date, "weekday", "UTC")}, ${count} open ${count === 1 ? "time" : "times"}`}
                className={cn(
                  "flex w-16 shrink-0 flex-col items-center gap-0.5 rounded-control border py-2 transition-colors disabled:opacity-40",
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
                    "text-[11px]",
                    selected ? "text-white/85" : "text-ink-tertiary",
                  )}
                >
                  {count || "—"}
                </span>
              </button>
            );
          })}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => scroll(1)}
          aria-label="Later days"
          className="max-sm:hidden"
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <p className="text-caption font-normal text-ink-tertiary">
        Times are shown in {zoneLabel(tz)} ({tz}).
      </p>
      {parts ? (
        <div className="flex flex-col gap-4">
          {(["Morning", "Afternoon", "Evening"] as const).map((part) => {
            const list = parts.get(part);
            if (!list?.length) return null;
            return (
              <fieldset key={part} className="flex flex-col gap-2">
                <legend className="mb-2 text-body-sm font-medium text-ink-secondary">
                  {part}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {list.map((slot) => {
                    const selected = slot.id === value;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(slot)}
                        className={cn(
                          "h-10 min-w-20 rounded-control border px-3 text-body-sm font-medium tabular transition-colors",
                          selected
                            ? "border-primary bg-primary-tint text-primary"
                            : "border-border-strong/50 bg-surface text-ink hover:border-primary",
                        )}
                      >
                        {formatDate(slot.startTime, "time", tz)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>
      ) : (
        <p className="text-body-sm text-ink-secondary">
          No open times on this day.
        </p>
      )}
    </div>
  );
}
