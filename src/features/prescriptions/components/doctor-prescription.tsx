"use client";

import { FilePen } from "lucide-react";
import { useState } from "react";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useConsultationPrescription } from "../api";
import { PrescriptionForm } from "./prescription-form";
import { PrescriptionView } from "./prescription-view";

const AMEND_DAYS = 7;

/** The doctor's prescription page for one consultation: write it, or view and amend it. */
export function DoctorPrescription({
  consultationId,
  status,
}: {
  consultationId: string;
  status: string;
}) {
  const q = useConsultationPrescription(consultationId);
  const [amending, setAmending] = useState(false);
  const done = `/doctor/appointments/${consultationId}`;
  if (q.isPending) return <ListSkeleton rows={3} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) {
    if (status !== "IN_PROGRESS" && status !== "COMPLETED") {
      return (
        <Notice tone="info">
          You can write the prescription once the consultation has started.
        </Notice>
      );
    }
    return <PrescriptionForm consultationId={consultationId} doneHref={done} />;
  }
  const { prescription, history } = q.data;
  const first = history.reduce(
    (a, b) => (a.version < b.version ? a : b),
    history[0] ?? prescription,
  );
  const canAmend =
    Date.now() - new Date(first.createdAt).getTime() < AMEND_DAYS * 86_400_000;
  if (amending)
    return (
      <PrescriptionForm
        consultationId={consultationId}
        current={prescription}
        doneHref={done}
      />
    );
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent>
          <PrescriptionView prescription={prescription} />
        </CardContent>
      </Card>
      {canAmend ? (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => setAmending(true)}
        >
          <FilePen aria-hidden />
          Amend prescription
        </Button>
      ) : (
        <p className="text-body-sm text-ink-secondary">
          Prescriptions can be amended for {AMEND_DAYS} days after they are
          first issued.
        </p>
      )}
    </div>
  );
}
