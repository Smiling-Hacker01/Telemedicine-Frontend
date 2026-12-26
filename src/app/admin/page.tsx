import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { AdminOverview } from "@/features/admin-overview";

export const metadata: Metadata = { title: "Overview" };

export default function AdminHomePage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="How the platform is doing right now."
      />
      <AdminOverview />
    </>
  );
}
