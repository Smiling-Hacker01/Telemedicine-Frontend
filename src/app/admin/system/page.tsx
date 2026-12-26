import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ServiceStatusPanel } from "@/features/admin-overview";
import { getServiceStatus } from "@/features/admin-overview/server";

export const metadata: Metadata = { title: "Service status" };

// Checked on every visit; a cached answer would hide an outage.
export const dynamic = "force-dynamic";

export default async function AdminSystemPage() {
  const status = await getServiceStatus();
  return (
    <>
      <PageHeader
        title="Service status"
        description="Whether the API and the services it depends on are answering."
      />
      <ServiceStatusPanel status={status} />
    </>
  );
}
