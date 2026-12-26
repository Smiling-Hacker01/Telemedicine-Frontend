import type { Metadata } from "next";
import { VerificationReview } from "@/features/admin-people";

export const metadata: Metadata = { title: "Review verification" };

export default async function AdminVerificationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VerificationReview id={id} />;
}
