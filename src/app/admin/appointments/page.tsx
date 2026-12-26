import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { BookingsList } from "@/features/admin-operations";

export const metadata: Metadata = { title: "Appointments" };

export default function AdminAppointmentsPage() {
  return (
    <>
      <PageHeader
        title="Appointments"
        description="Every booking across the platform."
      />
      <Suspense fallback={<ListSkeleton />}>
        <BookingsList />
      </Suspense>
    </>
  );
}
