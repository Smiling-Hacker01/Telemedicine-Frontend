import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/shared/states";
import { PatientAppointment } from "@/features/appointments";

export const metadata: Metadata = { title: "Appointment" };

export default async function PatientAppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PatientAppointment id={id} />
    </Suspense>
  );
}
