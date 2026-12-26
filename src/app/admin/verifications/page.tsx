import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { VerificationQueue } from "@/features/admin-people";

export const metadata: Metadata = { title: "Verifications" };

export default function AdminVerificationsPage() {
  return (
    <>
      <PageHeader
        title="Verifications"
        description="Licence checks sent by doctors, oldest first."
      />
      <Suspense fallback={<ListSkeleton />}>
        <VerificationQueue />
      </Suspense>
    </>
  );
}
