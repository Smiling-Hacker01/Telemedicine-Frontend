import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EarningsOverview } from "@/features/earnings";

export const metadata: Metadata = { title: "Earnings" };

export default function EarningsPage() {
  return (
    <>
      <PageHeader
        title="Earnings"
        description="What you have earned from consultations, and what has been paid out."
      />
      <EarningsOverview />
    </>
  );
}
