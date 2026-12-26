import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsultationRoom } from "@/features/consultation";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Consultation" };

export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  // Admins monitor appointments; only the two parties enter the room.
  if (user.role === "ADMIN") redirect("/admin/appointments");
  return <ConsultationRoom id={id} />;
}
