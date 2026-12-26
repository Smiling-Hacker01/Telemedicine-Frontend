"use client";

import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toaster";
import { formatDate, zoneLabel } from "@/lib/format";
import { useDeleteTemplate, useTemplates, type ScheduleTemplate } from "../api";
import { WEEKDAYS, syncSummary, type Weekday } from "../rules";
import { TemplateDialog } from "./template-dialog";

function time12(hhmm: string): string {
  if (hhmm === "24:00") return "midnight";
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return formatDate(new Date(Date.UTC(2000, 0, 1, h, m)), "time", "UTC");
}

/** Weekly hours: repeating blocks that keep two weeks of times open automatically. */
export function WeeklyHours() {
  const q = useTemplates();
  const [editing, setEditing] = useState<{
    template?: ScheduleTemplate;
    weekday?: Weekday;
  } | null>(null);

  return (
    <Card>
      <CardHeader className="flex-wrap items-center gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>Weekly hours</CardTitle>
          <p className="text-body-sm text-ink-secondary">
            Set them once; we keep the next two weeks of times open for you.
          </p>
        </div>
        <Button onClick={() => setEditing({})}>
          <Plus aria-hidden />
          Add weekly hours
        </Button>
      </CardHeader>
      <CardContent>
        {q.isPending ? (
          <ListSkeleton rows={4} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <>
            {q.data.length === 0 ? (
              <p className="mb-4 flex items-center gap-2 rounded-control bg-surface-muted/70 px-3 py-2.5 text-body-sm text-ink-secondary">
                <CalendarClock
                  className="size-4 shrink-0 text-ink-tertiary"
                  aria-hidden
                />
                No weekly hours yet. For example, add 9 am to 1 pm on each day
                you work.
              </p>
            ) : null}
            <ul className="flex flex-col divide-y divide-border">
              {WEEKDAYS.map(([weekday, label]) => {
                const blocks = q.data.filter((t) => t.weekday === weekday);
                return (
                  <li
                    key={weekday}
                    className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8rem_1fr] sm:items-start"
                  >
                    <span className="pt-1.5 text-body-sm font-medium text-ink">
                      {label}
                    </span>
                    {blocks.length ? (
                      <ul className="flex flex-col gap-2">
                        {blocks.map((t) => (
                          <TemplateRow
                            key={t.id}
                            template={t}
                            onEdit={() => setEditing({ template: t })}
                          />
                        ))}
                      </ul>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="text-body-sm text-ink-tertiary">
                          Not working
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing({ weekday })}
                        >
                          <Plus aria-hidden />
                          Add
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
      {editing ? (
        <TemplateDialog
          key={editing.template?.id ?? editing.weekday ?? "new"}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          template={editing.template}
          defaultWeekday={editing.weekday}
        />
      ) : null}
    </Card>
  );
}

function TemplateRow({
  template: t,
  onEdit,
}: {
  template: ScheduleTemplate;
  onEdit: () => void;
}) {
  const remove = useDeleteTemplate();
  const [confirming, setConfirming] = useState(false);
  const range = `${time12(t.startTime)} – ${time12(t.endTime)}`;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-border bg-surface py-2 pr-2 pl-3">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm font-medium text-ink tabular">
          {range}{" "}
          <span className="font-normal text-ink-tertiary">
            {zoneLabel(t.timezone)}
          </span>
        </span>
        <span className="text-caption text-ink-secondary">
          {t.slotDurationMinutes}-minute slots
          {t.bufferMinutes ? `, ${t.bufferMinutes}-minute gap` : ""}
          {t.effectiveFrom > today
            ? ` · from ${formatDate(`${t.effectiveFrom}T12:00:00Z`, "date", "UTC")}`
            : ""}
          {t.effectiveTo
            ? ` · until ${formatDate(`${t.effectiveTo}T12:00:00Z`, "date", "UTC")}`
            : ""}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Edit ${range}`}
        onClick={onEdit}
      >
        <Pencil aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete ${range}`}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete these weekly hours?"
        description="Open times they created are closed. Times patients already booked stay booked."
        confirmLabel="Delete"
        tone="danger"
        onConfirm={async () => {
          const result = await remove.mutateAsync(t.id);
          toast.success(`Weekly hours deleted. ${syncSummary(result.slots)}`);
        }}
      />
    </li>
  );
}
