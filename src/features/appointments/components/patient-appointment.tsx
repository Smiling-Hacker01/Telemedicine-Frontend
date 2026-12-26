"use client";

import { CalendarClock, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Countdown } from "@/components/shared/countdown";
import { DateTime } from "@/components/shared/date-time";
import { Money } from "@/components/shared/money";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  IntakeForm,
  IntakeSummary,
  isRoomOpen,
  opensAt,
} from "@/features/consultation";
import { InvoiceButton } from "@/features/payments";
import { ReviewAction } from "@/features/reviews";
import { doctorName } from "@/lib/format";
import { useAppointment } from "../api";
import { canPatientCancel, rescheduleBlock } from "../rules";
import { CancelButton } from "./cancel-button";
import { Facts, Section } from "./detail-parts";
import { RescheduleDialog } from "./reschedule-dialog";

export function PatientAppointment({ id }: { id: string }) {
  const q = useAppointment(id);
  const params = useSearchParams();
  const [moving, setMoving] = useState(false);
  if (q.isPending) return <ListSkeleton rows={4} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data;
  const name = doctorName(c.doctor);
  const blocked = rescheduleBlock(c);
  const intakeOpen =
    (c.status === "SCHEDULED" || c.status === "PENDING_PAYMENT") &&
    !c.hasIntake;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        back={{ href: "/patient/appointments", label: "Appointments" }}
        title={name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {c.doctor?.specialties.join(", ")}{" "}
            <StatusBadge kind="consultation" status={c.status} />
          </span>
        }
        actions={
          c.status === "SCHEDULED" || c.status === "IN_PROGRESS" ? (
            <Button asChild size="lg">
              <Link href={`/consultations/${c.id}`}>
                <MonitorPlay aria-hidden />
                {isRoomOpen(c) ? "Join consultation" : "Open consultation room"}
              </Link>
            </Button>
          ) : null
        }
      />
      {params.get("paid") ? (
        <Notice tone="success" title="Payment received">
          Your appointment is confirmed. We&apos;ve emailed you the details.
        </Notice>
      ) : null}
      {c.status === "PENDING_PAYMENT" ? (
        <Notice
          tone="warning"
          title="Awaiting payment"
          action={
            <Button asChild size="sm">
              <Link href={`/patient/appointments/${c.id}/pay`}>Pay now</Link>
            </Button>
          }
        >
          {c.paymentDueAt ? (
            <>
              Pay within{" "}
              <Countdown
                until={c.paymentDueAt}
                onExpire={() => void q.refetch()}
                className="font-semibold"
              />{" "}
              or the time is released.
            </>
          ) : (
            "Pay to confirm this time."
          )}
        </Notice>
      ) : null}
      {c.status === "SCHEDULED" && !isRoomOpen(c) ? (
        <Notice tone="info">
          The consultation room opens at{" "}
          <DateTime value={opensAt(c)} showZone />.
        </Notice>
      ) : null}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Section title="Details">
            <Facts c={c} />
          </Section>
          <Section title="Before your visit">
            {intakeOpen ? (
              <>
                <p className="mb-4 text-body-sm text-ink-secondary">
                  Tell your doctor about your symptoms, medicines and allergies
                  so the consultation starts well.
                </p>
                <IntakeForm consultationId={c.id} />
              </>
            ) : (
              <IntakeSummary
                consultationId={c.id}
                hasIntake={c.hasIntake}
                viewer="PATIENT"
              />
            )}
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          {c.status === "SCHEDULED" || c.status === "PENDING_PAYMENT" ? (
            <Section title="Change of plans">
              <div className="flex flex-col items-start gap-2">
                {c.status === "SCHEDULED" ? (
                  <>
                    <Button
                      variant="secondary"
                      disabled={!!blocked}
                      onClick={() => setMoving(true)}
                    >
                      <CalendarClock aria-hidden />
                      Move to another time
                    </Button>
                    {blocked ? (
                      <p className="text-caption font-normal text-ink-secondary">
                        {blocked}
                      </p>
                    ) : null}
                  </>
                ) : null}
                {canPatientCancel(c) ? (
                  <CancelButton consultation={c} viewer="PATIENT" />
                ) : null}
              </div>
              {moving ? (
                <RescheduleDialog
                  consultation={c}
                  open={moving}
                  onOpenChange={setMoving}
                />
              ) : null}
            </Section>
          ) : null}
          {c.payment ? (
            <Section
              title="Payment"
              action={
                c.payment.status === "SUCCESS" ||
                c.payment.status === "REFUNDED" ||
                c.payment.status === "REFUND_PENDING" ? (
                  <InvoiceButton consultationId={c.id} />
                ) : undefined
              }
            >
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body-sm">
                <dt className="text-ink-tertiary">Amount</dt>
                <dd className="text-right">
                  <Money
                    amount={c.payment.amount}
                    currency={c.payment.currency}
                  />
                </dd>
                <dt className="text-ink-tertiary">Status</dt>
                <dd className="text-right">
                  <StatusBadge kind="payment" status={c.payment.status} />
                </dd>
              </dl>
            </Section>
          ) : null}
          {c.status === "COMPLETED" ? (
            <Section title="After your visit">
              <div className="flex flex-col gap-4">
                {c.hasPrescription ? (
                  <Button asChild variant="secondary" className="self-start">
                    <Link href={`/patient/prescriptions/${c.id}`}>
                      View prescription
                    </Link>
                  </Button>
                ) : (
                  <p className="text-body-sm text-ink-secondary">
                    Your doctor hasn&apos;t written a prescription for this
                    visit.
                  </p>
                )}
                <ReviewAction consultationId={c.id} doctorName={name} />
              </div>
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
