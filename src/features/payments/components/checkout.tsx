"use client";

import {
  CheckCircle2,
  FlaskConical,
  LockKeyhole,
  TimerOff,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/shared/countdown";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Money } from "@/components/shared/money";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toaster";
import { site } from "@/config/site";
import { errorMessage, isApiError, type Schema } from "@/lib/api";
import { doctorName } from "@/lib/format";
import {
  useInitiatePayment,
  useInvalidatePayments,
  usePayment,
  useSandboxComplete,
} from "../api";
import { openRazorpay } from "../razorpay";

type Consultation = Schema<"Consultation">;
type Phase =
  "ready" | "starting" | "in-provider" | "test-mode" | "confirming" | "failed";

/** Pays for a booking that is awaiting payment, with the provider the backend chose. */
export function Checkout({
  consultation,
  email,
}: {
  consultation: Consultation;
  email: string;
}) {
  const router = useRouter();
  const initiate = useInitiatePayment();
  const sandbox = useSandboxComplete();
  const invalidate = useInvalidatePayments();
  const [phase, setPhase] = useState<Phase>("ready");
  const [failure, setFailure] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const payment = usePayment(consultation.id, { poll: phase === "confirming" });
  const appointmentHref = `/patient/appointments/${consultation.id}`;
  const dueAt = initiate.data?.payBy ?? consultation.paymentDueAt;
  const amount =
    consultation.payment?.amount ??
    consultation.doctor?.consultationFee ??
    null;

  const status = payment.data?.status;
  useEffect(() => {
    if (phase !== "confirming") return;
    if (status === "SUCCESS") {
      invalidate();
      toast.success("Payment received. Your appointment is confirmed.");
      router.replace(`${appointmentHref}?paid=1`);
    } else if (status === "FAILED") {
      setFailure(
        payment.data?.failureReason ?? "The payment didn't go through.",
      );
      setPhase("failed");
    }
  }, [
    phase,
    status,
    payment.data?.failureReason,
    invalidate,
    router,
    appointmentHref,
  ]);

  // Stop waiting after two minutes and say so, rather than spinning forever.
  useEffect(() => {
    if (phase !== "confirming") return;
    const t = window.setTimeout(() => {
      setFailure(
        "We haven't heard back from the payment provider yet. If money left your account, the booking will update on its own; you can check your appointment in a few minutes.",
      );
      setPhase("failed");
    }, 120_000);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (consultation.status !== "PENDING_PAYMENT") {
    return (
      <Notice
        tone={consultation.status === "CANCELLED" ? "warning" : "success"}
        title={
          consultation.status === "CANCELLED"
            ? "This booking was cancelled"
            : "This booking is already paid"
        }
        action={
          <Button asChild size="sm">
            <Link href={appointmentHref}>View appointment</Link>
          </Button>
        }
      >
        {consultation.status === "CANCELLED"
          ? "Unpaid bookings are released when the payment time runs out."
          : "Nothing more to pay."}
      </Notice>
    );
  }

  async function start() {
    setFailure(null);
    setPhase("starting");
    try {
      const started = await initiate.mutateAsync(consultation.id);
      if (started.status === "SUCCESS") {
        setPhase("confirming");
        return;
      }
      if (started.checkout.provider === "mock") {
        setPhase("test-mode");
        return;
      }
      if (started.checkout.provider !== "razorpay" || !started.checkout.keyId) {
        throw new Error(
          "This payment method isn't available. Please contact support.",
        );
      }
      setPhase("in-provider");
      await openRazorpay(
        {
          key: started.checkout.keyId,
          order_id: started.checkout.orderId,
          amount: started.checkout.amountMinor,
          currency: started.checkout.currency,
          name: site.name,
          description: `Consultation ${started.bookingReference}`,
          prefill: { email },
          theme: { color: "#0E5A52" },
        },
        {
          onPaid: () => setPhase("confirming"),
          onDismiss: () => setPhase((p) => (p === "in-provider" ? "ready" : p)),
          onFailed: (reason) => {
            setFailure(reason);
            setPhase("failed");
          },
        },
      );
    } catch (e) {
      if (isApiError(e) && e.errorCode === "PAYMENT_HOLD_EXPIRED")
        setExpired(true);
      setFailure(
        e instanceof Error && !isApiError(e) ? e.message : errorMessage(e),
      );
      setPhase("failed");
    }
  }

  async function finishTest(outcome: "success" | "failure") {
    if (!initiate.data) return;
    try {
      await sandbox.mutateAsync({
        paymentId: initiate.data.paymentId,
        outcome,
      });
      setPhase("confirming");
    } catch (e) {
      setFailure(errorMessage(e));
      setPhase("failed");
    }
  }

  if (expired) {
    return (
      <Notice
        tone="warning"
        title="The time to pay ran out"
        action={
          <Button asChild size="sm">
            <Link
              href={
                consultation.doctor
                  ? `/doctors/${consultation.doctorId}`
                  : "/doctors"
              }
            >
              Book again
            </Link>
          </Button>
        }
      >
        The slot was released. Nothing was charged.
      </Notice>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader>
        <CardTitle>Pay for your consultation</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
          <dt className="text-ink-tertiary">Doctor</dt>
          <dd className="text-right text-ink">
            {doctorName(consultation.doctor)}
          </dd>
          <dt className="text-ink-tertiary">When</dt>
          <dd className="text-right text-ink">
            <DateTime value={consultation.scheduledStartTime} showZone />
          </dd>
          <dt className="text-ink-tertiary">Reference</dt>
          <dd className="text-right font-mono text-ink">
            {consultation.bookingReference}
          </dd>
          <dt className="text-ink-tertiary">Amount</dt>
          <dd className="text-right text-subtitle font-semibold text-ink">
            <Money amount={amount} />
          </dd>
        </dl>
        {dueAt ? (
          <p className="flex items-center gap-2 rounded-control bg-warning-tint px-3 py-2 text-body-sm text-warning">
            <TimerOff className="size-4" aria-hidden />
            Pay within{" "}
            <Countdown
              until={dueAt}
              onExpire={() => setExpired(true)}
              className="font-semibold"
            />{" "}
            to keep this time.
          </p>
        ) : null}
        {phase === "test-mode" ? (
          <div className="flex flex-col gap-3 rounded-card border border-dashed border-info/40 bg-info-tint p-4">
            <p className="flex items-center gap-2 text-body-sm font-semibold text-info">
              <FlaskConical className="size-4" aria-hidden />
              Test mode: no real money moves
            </p>
            <p className="text-body-sm text-ink-secondary">
              This server uses the test payment provider. Choose how the payment
              should end.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => finishTest("success")}
                loading={sandbox.isPending}
              >
                <CheckCircle2 aria-hidden />
                Complete payment
              </Button>
              <Button
                variant="secondary"
                onClick={() => finishTest("failure")}
                disabled={sandbox.isPending}
              >
                Decline payment
              </Button>
            </div>
          </div>
        ) : null}
        {phase === "confirming" ? (
          <p
            className="flex items-center gap-2 text-body-sm text-ink-secondary"
            role="status"
          >
            <Spinner className="text-primary" />
            Confirming your payment…
          </p>
        ) : null}
        <FormError message={phase === "failed" ? failure : null} />
      </CardContent>
      {phase === "ready" ||
      phase === "starting" ||
      phase === "failed" ||
      phase === "in-provider" ? (
        <CardFooter className="flex-col items-stretch gap-2">
          <Button
            size="lg"
            block
            onClick={start}
            loading={phase === "starting" || phase === "in-provider"}
          >
            <LockKeyhole aria-hidden />
            {phase === "failed" ? "Try again" : "Pay"} <Money amount={amount} />
          </Button>
          <p className="text-center text-caption font-normal text-ink-tertiary">
            Card, UPI and net banking are handled by our payment provider.
          </p>
        </CardFooter>
      ) : null}
    </Card>
  );
}
