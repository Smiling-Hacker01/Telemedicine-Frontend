"use client";

import { CalendarCheck, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { useViewerTimeZone } from "@/components/shared/date-time";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isRoomOpen } from "@/features/consultation";
import { dayKey, formatDate, fullName } from "@/lib/format";
import { useUpcoming, type Consultation } from "../api";
import { AppointmentRow, TYPE_ICON, TYPE_LABEL } from "./appointment-row";

function TodayItem({ c, timeZone }: { c: Consultation; timeZone: string }) {
  const patient = fullName(c.patient, "Patient");
  const Icon = TYPE_ICON[c.consultationType];
  const open = isRoomOpen(c);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
      <div className="w-20 shrink-0 text-body-sm font-semibold text-ink tabular">
        {formatDate(c.scheduledStartTime, "time", timeZone)}
      </div>
      <Avatar name={patient} />
      <Link
        href={`/doctor/appointments/${c.id}`}
        className="flex min-w-0 flex-1 flex-col hover:underline"
      >
        <span className="truncate font-medium text-ink">{patient}</span>
        <span className="inline-flex items-center gap-1 text-body-sm text-ink-secondary">
          <Icon className="size-3.5" aria-hidden />
          {TYPE_LABEL[c.consultationType]}
          {c.hasIntake ? " · Pre-visit form filled" : ""}
        </span>
      </Link>
      <StatusBadge kind="consultation" status={c.status} />
      {open ? (
        <Button asChild size="sm">
          <Link href={`/consultations/${c.id}`}>
            <MonitorPlay aria-hidden />
            Join
          </Link>
        </Button>
      ) : null}
    </li>
  );
}

/** A doctor's day: today's consultations in time order, then what comes next. */
export function DoctorAgenda() {
  const tz = useViewerTimeZone();
  const q = useUpcoming(50);
  const today = dayKey(new Date(), tz);
  const list = q.data ?? [];
  const todays = list.filter(
    (c) =>
      c.status === "IN_PROGRESS" || dayKey(c.scheduledStartTime, tz) === today,
  );
  const later = list.filter((c) => !todays.includes(c)).slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
      <Card>
        <CardHeader>
          <CardTitle>
            Today{" "}
            <span className="font-normal text-ink-tertiary">
              · {formatDate(new Date(), "weekday", tz)}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {q.isPending ? (
            <ListSkeleton rows={3} />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : todays.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No consultations today"
              description="Bookings for today appear here as patients make them."
              action={
                <Button asChild variant="secondary">
                  <Link href="/doctor/schedule">Open more times</Link>
                </Button>
              }
              className="py-8"
            />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {todays.map((c) => (
                <TodayItem key={c.id} c={c} timeZone={tz} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Coming up</CardTitle>
          <Button asChild variant="link" size="sm" className="h-auto px-0">
            <Link href="/doctor/appointments">All appointments</Link>
          </Button>
        </CardHeader>
        <CardContent className="px-2 sm:px-3">
          {q.isPending ? (
            <ListSkeleton rows={3} />
          ) : q.isError ? null : later.length === 0 ? (
            <p className="px-3 py-4 text-body-sm text-ink-secondary">
              Nothing booked after today yet.
            </p>
          ) : (
            <ul className="flex flex-col">
              {later.map((c) => (
                <AppointmentRow
                  key={c.id}
                  c={c}
                  viewer="DOCTOR"
                  href={`/doctor/appointments/${c.id}`}
                  compact
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
