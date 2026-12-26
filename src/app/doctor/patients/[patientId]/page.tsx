import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { PatientHistory } from "@/features/appointments";

export const metadata: Metadata = { title: "Past visits" };

export default async function PatientHistoryPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  return (
    <>
      <PageHeader
        back={{ href: "/doctor/appointments", label: "Appointments" }}
        title="Visits with this patient"
      />
      <Suspense fallback={<ListSkeleton />}>
        <PatientHistory patientId={patientId} />
      </Suspense>
    </>
  );
}
