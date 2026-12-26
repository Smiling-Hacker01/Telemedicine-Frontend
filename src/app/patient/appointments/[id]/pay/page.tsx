import type { Metadata } from "next";
import { PayForAppointment } from "@/features/appointments";

export const metadata: Metadata = { title: "Payment" };

export default async function PayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <PayForAppointment id={(await params).id} />;
}
