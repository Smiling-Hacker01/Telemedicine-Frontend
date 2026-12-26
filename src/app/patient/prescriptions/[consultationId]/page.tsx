import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ConsultationPrescription } from "@/features/prescriptions";

export const metadata: Metadata = { title: "Prescription" };

export default async function PrescriptionPage({
  params,
}: {
  params: Promise<{ consultationId: string }>;
}) {
  const { consultationId } = await params;
  return (
    <>
      <PageHeader
        back={{ href: "/patient/prescriptions", label: "Prescriptions" }}
        title="Prescription"
      />
      <ConsultationPrescription consultationId={consultationId} />
    </>
  );
}
