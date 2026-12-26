"use client";

import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { DoctorPrescription } from "@/features/prescriptions";
import { fullName } from "@/lib/format";
import { useAppointment } from "../api";

/** Writing or amending the prescription for one of the doctor's consultations. */
export function DoctorPrescriptionScreen({
  consultationId,
}: {
  consultationId: string;
}) {
  const q = useAppointment(consultationId);
  if (q.isPending) return <ListSkeleton rows={4} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        back={{ href: `/doctor/appointments/${c.id}`, label: "Appointment" }}
        title="Prescription"
        description={`For ${fullName(c.patient, "the patient")} · ${c.bookingReference}`}
      />
      <DoctorPrescription consultationId={c.id} status={c.status} />
    </div>
  );
}
