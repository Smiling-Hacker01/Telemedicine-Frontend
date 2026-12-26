import type { ReactNode } from "react";
import { DateTime } from "@/components/shared/date-time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Consultation } from "../api";
import { TYPE_LABEL } from "./appointment-row";

export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function Facts({ c }: { c: Consultation }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body-sm">
      <dt className="text-ink-tertiary">When</dt>
      <dd className="text-ink">
        <DateTime value={c.scheduledStartTime} showZone /> to{" "}
        <DateTime value={c.scheduledEndTime} style="time" />
      </dd>
      <dt className="text-ink-tertiary">Type</dt>
      <dd className="text-ink">
        {TYPE_LABEL[c.consultationType]} consultation
      </dd>
      <dt className="text-ink-tertiary">Reference</dt>
      <dd className="font-mono text-ink">{c.bookingReference}</dd>
      {c.rescheduleCount > 0 ? (
        <>
          <dt className="text-ink-tertiary">Moved</dt>
          <dd className="text-ink">{c.rescheduleCount} of 2 times</dd>
        </>
      ) : null}
      {c.notes ? (
        <>
          <dt className="text-ink-tertiary">Note</dt>
          <dd className="whitespace-pre-wrap text-ink">{c.notes}</dd>
        </>
      ) : null}
      {c.status === "CANCELLED" && c.cancellationReason ? (
        <>
          <dt className="text-ink-tertiary">Cancelled</dt>
          <dd className="text-ink">{c.cancellationReason}</dd>
        </>
      ) : null}
    </dl>
  );
}
