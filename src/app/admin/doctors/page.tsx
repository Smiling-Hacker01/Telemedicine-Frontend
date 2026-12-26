import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { DoctorsList } from "@/features/admin-people";

export const metadata: Metadata = { title: "Doctors" };

export default function AdminDoctorsPage() {
  return (
    <>
      <PageHeader
        title="Doctors"
        description="Doctor profiles and their verification state."
      />
      <Suspense fallback={<ListSkeleton />}>
        <DoctorsList />
      </Suspense>
    </>
  );
}
