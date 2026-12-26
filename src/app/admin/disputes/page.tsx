import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { DisputesList } from "@/features/admin-operations";

export const metadata: Metadata = { title: "Disputes" };

export default function AdminDisputesPage() {
  return (
    <>
      <PageHeader
        title="Disputes"
        description="Chargebacks and payment disputes, and where each one stands."
      />
      <Suspense fallback={<ListSkeleton />}>
        <DisputesList />
      </Suspense>
    </>
  );
}
