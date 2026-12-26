import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { NotificationInbox } from "@/features/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Notifications" />
      <Suspense fallback={<ListSkeleton />}>
        <NotificationInbox />
      </Suspense>
    </div>
  );
}
