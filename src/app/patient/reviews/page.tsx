import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { MyReviews } from "@/features/reviews";

export const metadata: Metadata = { title: "My reviews" };

export default function ReviewsPage() {
  return (
    <>
      <PageHeader
        title="My reviews"
        description="You can edit a review for 7 days after writing it."
      />
      <Suspense fallback={<ListSkeleton />}>
        <MyReviews />
      </Suspense>
    </>
  );
}
