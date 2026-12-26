import type { Metadata } from "next";
import { DoctorAppointment } from "@/features/appointments";

export const metadata: Metadata = { title: "Appointment" };

export default async function DoctorAppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DoctorAppointment id={id} />;
}
