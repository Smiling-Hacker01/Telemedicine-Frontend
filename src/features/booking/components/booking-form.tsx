"use client";

import { Headphones, MessageSquare, Video } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { DateTime, useViewerTimeZone } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Money } from "@/components/shared/money";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioItem } from "@/components/ui/controls";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { EmailVerificationNotice } from "@/features/auth";
import { isApiError, newIdempotencyKey } from "@/lib/api";
import { addDays, dayKey, doctorName, fullName } from "@/lib/format";
import { useSessionUser } from "@/lib/session/context";
import { cn } from "@/lib/utils";
import {
  useAvailableSlots,
  useCreateBooking,
  usePublicDoctor,
  type CreateBooking,
} from "../api";

const TYPES = [
  {
    value: "VIDEO",
    label: "Video call",
    icon: Video,
    text: "See and talk to the doctor.",
  },
  {
    value: "AUDIO",
    label: "Voice call",
    icon: Headphones,
    text: "Talk without video.",
  },
  {
    value: "CHAT",
    label: "Chat",
    icon: MessageSquare,
    text: "Message the doctor in writing.",
  },
] as const;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Confirms a chosen time, books it and moves on to payment. */
export function BookingForm({
  doctorId,
  slotId,
}: {
  doctorId: string;
  slotId: string;
}) {
  const router = useRouter();
  const user = useSessionUser();
  const tz = useViewerTimeZone();
  const today = useMemo(() => dayKey(new Date(), tz), [tz]);
  const doctor = usePublicDoctor(doctorId);
  const slots = useAvailableSlots(doctorId, today, addDays(today, 29), tz);
  const create = useCreateBooking();
  const key = useRef(newIdempotencyKey());
  const [type, setType] = useState<CreateBooking["consultationType"]>("VIDEO");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<{
    message: string;
    slotGone?: boolean;
  } | null>(null);

  if (doctor.isPending || slots.isPending) return <ListSkeleton rows={3} />;
  if (doctor.isError)
    return <ErrorState error={doctor.error} onRetry={() => doctor.refetch()} />;
  if (slots.isError)
    return <ErrorState error={slots.error} onRetry={() => slots.refetch()} />;

  const d = doctor.data;
  const slot = slots.data.items.find((s) => s.id === slotId);
  const backToDoctor = `/doctors/${doctorId}`;

  if (!slot || new Date(slot.startTime).getTime() <= Date.now()) {
    return (
      <Notice
        tone="warning"
        title="This time is no longer available"
        action={
          <Button asChild size="sm">
            <Link href={backToDoctor}>Choose another time</Link>
          </Button>
        }
      >
        Someone may have just booked it, or the doctor closed it.
      </Notice>
    );
  }

  async function book() {
    setError(null);
    const body: CreateBooking = {
      slotId,
      consultationType: type,
      idempotencyKey: key.current,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const consultation = await create.mutateAsync(body);
        router.replace(`/patient/appointments/${consultation.id}/pay`);
        return;
      } catch (e) {
        // The same request is still being processed: wait and ask again with the same key.
        if (
          isApiError(e) &&
          e.errorCode === "IDEMPOTENCY_IN_PROGRESS" &&
          attempt < 3
        ) {
          await wait(1200);
          continue;
        }
        if (isApiError(e) && e.errorCode === "SLOT_UNAVAILABLE") {
          void slots.refetch();
          setError({
            message: "This time was just taken. Please choose another one.",
            slotGone: true,
          });
        } else if (
          isApiError(e) &&
          (e.errorCode === "DOCTOR_UNAVAILABLE" ||
            e.errorCode === "DOCTOR_NOT_VERIFIED")
        ) {
          setError({
            message:
              "This doctor can't take bookings right now. Please choose another doctor.",
          });
        } else {
          setError({
            message: isApiError(e)
              ? e.detail
              : "The booking didn't go through. Please try again.",
          });
        }
        return;
      }
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        {!user.emailVerified ? (
          <EmailVerificationNotice
            email={user.email}
            reason="You need a confirmed email address to book."
          />
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle>How would you like to consult?</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={type}
              onValueChange={(v) =>
                setType(v as CreateBooking["consultationType"])
              }
              className="grid gap-2 sm:grid-cols-3"
              aria-label="Consultation type"
            >
              {TYPES.map((t) => (
                <label
                  key={t.value}
                  className={cn(
                    "flex cursor-pointer flex-col gap-2 rounded-control border p-3 transition-colors",
                    type === t.value
                      ? "border-primary bg-primary-tint"
                      : "border-border hover:bg-surface-muted",
                  )}
                >
                  <span className="flex items-center justify-between">
                    <t.icon className="size-5 text-primary" aria-hidden />
                    <RadioItem value={t.value} aria-label={t.label} />
                  </span>
                  <span className="text-body-sm font-semibold text-ink">
                    {t.label}
                  </span>
                  <span className="text-caption font-normal text-ink-secondary">
                    {t.text}
                  </span>
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Anything the doctor should know?</CardTitle>
          </CardHeader>
          <CardContent>
            <Field
              label="Note for the doctor"
              optional
              hint="You can add symptoms and medicines in detail after booking."
            >
              {(c) => (
                <Textarea
                  {...c}
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              )}
            </Field>
          </CardContent>
        </Card>
      </div>
      <Card className="h-fit lg:sticky lg:top-24">
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar name={fullName(d)} />
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-2 font-semibold text-ink">
                {doctorName(d)} <VerifiedBadge verified={d.isVerified} />
              </span>
              <span className="truncate text-body-sm text-ink-secondary">
                {d.specialties.join(", ")}
              </span>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
            <dt className="text-ink-tertiary">When</dt>
            <dd className="text-right text-ink">
              <DateTime value={slot.startTime} showZone />
            </dd>
            <dt className="text-ink-tertiary">Type</dt>
            <dd className="text-right text-ink">
              {TYPES.find((t) => t.value === type)?.label}
            </dd>
            <dt className="text-ink-tertiary">Fee</dt>
            <dd className="text-right font-semibold text-ink">
              <Money amount={d.consultationFee} />
            </dd>
          </dl>
          <p className="text-caption font-normal text-ink-secondary">
            We hold this time for you while you pay. If you cancel later, the
            full amount is refunded.
          </p>
          <FormError message={error?.message} />
        </CardContent>
        <CardFooter className="flex-col items-stretch">
          {error?.slotGone ? (
            <Button asChild size="lg" block>
              <Link href={backToDoctor}>Choose another time</Link>
            </Button>
          ) : (
            <Button
              size="lg"
              block
              loading={create.isPending}
              disabled={!user.emailVerified}
              onClick={book}
            >
              Book and pay <Money amount={d.consultationFee} />
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
