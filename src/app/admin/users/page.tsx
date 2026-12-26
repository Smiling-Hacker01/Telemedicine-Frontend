import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ListSkeleton } from "@/components/shared/states";
import { UsersList } from "@/features/admin-people";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader
        title="Users"
        description="Every account on Divish Telemedicine. Deactivate, unlock or reset two-step sign-in."
      />
      <Suspense fallback={<ListSkeleton />}>
        <UsersList />
      </Suspense>
    </>
  );
}
