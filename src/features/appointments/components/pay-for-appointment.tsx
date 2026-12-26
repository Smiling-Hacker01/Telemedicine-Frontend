"use client";

import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { Checkout } from "@/features/payments";
import { useSessionUser } from "@/lib/session/context";
import { useAppointment } from "../api";

export function PayForAppointment({ id }: { id: string }) {
  const user = useSessionUser();
  const q = useAppointment(id);
  return (
    <>
      <PageHeader
        back={{ href: `/patient/appointments/${id}`, label: "Appointment" }}
        title="Payment"
      />
      {q.isPending ? (
        <ListSkeleton rows={2} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Checkout consultation={q.data} email={user.email} />
      )}
    </>
  );
}
