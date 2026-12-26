import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { PayoutsView } from "@/features/admin-operations";

export const metadata: Metadata = { title: "Payouts" };

export default function AdminPayoutsPage() {
  return (
    <>
      <PageHeader
        title="Payouts"
        description="What each doctor is owed, and the payouts already made."
      />
      <Suspense fallback={<ListSkeleton />}>
        <PayoutsView />
      </Suspense>
    </>
  );
}
