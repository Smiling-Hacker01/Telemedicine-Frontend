import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { AppointmentList } from "@/features/appointments";

export const metadata: Metadata = { title: "Appointments" };

export default function PatientAppointmentsPage() {
  return (
    <>
      <PageHeader title="Appointments" />
      <Suspense fallback={<ListSkeleton />}>
        <AppointmentList viewer="PATIENT" />
      </Suspense>
    </>
  );
}
