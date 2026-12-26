import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { AuditLog } from "@/features/admin-trust";

export const metadata: Metadata = { title: "Audit log" };

export default function AdminAuditPage() {
  return (
    <>
      <PageHeader
        title="Audit log"
        description="A record of sensitive actions: who did what, and when."
      />
      <Suspense fallback={<ListSkeleton />}>
        <AuditLog />
      </Suspense>
    </>
  );
}
