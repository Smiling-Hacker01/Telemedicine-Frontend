import type { Metadata } from "next";
import { DoctorPrescriptionScreen } from "@/features/appointments";

export const metadata: Metadata = { title: "Prescription" };

export default async function DoctorPrescriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DoctorPrescriptionScreen consultationId={id} />;
}
