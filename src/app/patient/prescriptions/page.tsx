import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { MyPrescriptions } from "@/features/prescriptions";

export const metadata: Metadata = { title: "Prescriptions" };

export default function PrescriptionsPage() {
  return (
    <>
      <PageHeader
        title="Prescriptions"
        description="Every prescription is digitally signed. Pharmacies can check it with the QR code on the PDF."
      />
      <Suspense fallback={<ListSkeleton />}>
        <MyPrescriptions />
      </Suspense>
    </>
  );
}
