"use client";

import { CalendarPlus, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Notice,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isRoomOpen } from "@/features/consultation";
import { doctorName } from "@/lib/format";
import { useMyAppointments, useUpcoming } from "../api";
import { AppointmentRow, TYPE_LABEL } from "./appointment-row";

/** The patient's home: what needs doing, the next appointment, and what's after it. */
export function PatientAgenda() {
  const upcoming = useUpcoming(4);
  const unpaid = useMyAppointments("PENDING_PAYMENT", 1, 5);
  const next = upcoming.data?.[0];
  return (
    <div className="flex flex-col gap-5">
      {unpaid.data?.items.length ? (
        <div className="flex flex-col gap-2">
          {unpaid.data.items.map((c) => (
            <Notice
              key={c.id}
              tone="warning"
              title={`Awaiting payment: ${doctorName(c.doctor)}`}
              action={
                <Button asChild size="sm">
                  <Link href={`/patient/appointments/${c.id}/pay`}>
                    Pay now
                  </Link>
                </Button>
              }
            >
              <DateTime value={c.scheduledStartTime} showZone />. Unpaid
              bookings are released after a short time.
            </Notice>
          ))}
        </div>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Your next appointment</CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming.isPending ? (
            <ListSkeleton rows={1} />
          ) : upcoming.isError ? (
            <ErrorState
              error={upcoming.error}
              onRetry={() => upcoming.refetch()}
            />
          ) : !next ? (
            <EmptyState
              icon={CalendarPlus}
              title="Nothing booked"
              description="Find a doctor and book a video, voice or chat consultation."
              action={
                <Button asChild>
                  <Link href="/doctors">Find a doctor</Link>
                </Button>
              }
              className="py-6"
            />
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar name={doctorName(next.doctor)} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-subtitle font-semibold text-ink">
                  {doctorName(next.doctor)}
                </p>
                <p className="text-body text-ink-secondary">
                  <DateTime value={next.scheduledStartTime} style="weekday" />,{" "}
                  <DateTime
                    value={next.scheduledStartTime}
                    style="time"
                    showZone
                  />{" "}
                  · {TYPE_LABEL[next.consultationType]}
                </p>
                <StatusBadge
                  kind="consultation"
                  status={next.status}
                  className="w-fit"
                />
              </div>
              <div className="flex gap-2">
                <Button asChild variant="secondary">
                  <Link href={`/patient/appointments/${next.id}`}>Details</Link>
                </Button>
                {isRoomOpen(next) ? (
                  <Button asChild>
                    <Link href={`/consultations/${next.id}`}>
                      <MonitorPlay aria-hidden />
                      Join now
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {upcoming.data && upcoming.data.length > 1 ? (
        <Card className="p-1 sm:p-2">
          <CardHeader className="pb-1">
            <CardTitle>Coming up</CardTitle>
            <Link
              href="/patient/appointments"
              className="text-body-sm font-medium text-primary hover:underline"
            >
              All appointments
            </Link>
          </CardHeader>
          <ul className="divide-y divide-border px-1 pb-1">
            {upcoming.data.slice(1).map((c) => (
              <AppointmentRow
                key={c.id}
                c={c}
                viewer="PATIENT"
                href={`/patient/appointments/${c.id}`}
              />
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
