import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { ReviewsModeration } from "@/features/admin-trust";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return (
    <>
      <PageHeader
        title="Reviews"
        description="Patient reviews of doctors. Hide one that breaks the rules."
      />
      <Suspense fallback={<ListSkeleton />}>
        <ReviewsModeration />
      </Suspense>
    </>
  );
}
