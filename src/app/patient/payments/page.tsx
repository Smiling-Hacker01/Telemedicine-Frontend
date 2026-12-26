import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { PaymentHistory } from "@/features/payments";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return (
    <>
      <PageHeader
        title="Payments"
        description="Receipts, refunds and GST invoices for your consultations."
      />
      <Suspense fallback={<ListSkeleton />}>
        <PaymentHistory />
      </Suspense>
    </>
  );
}
