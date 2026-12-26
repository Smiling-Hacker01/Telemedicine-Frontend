import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { PaymentsList } from "@/features/admin-operations";

export const metadata: Metadata = { title: "Payments" };

export default function AdminPaymentsPage() {
  return (
    <>
      <PageHeader
        title="Payments"
        description="Patient payments. Refund or record a dispute from here."
      />
      <Suspense fallback={<ListSkeleton />}>
        <PaymentsList />
      </Suspense>
    </>
  );
}
