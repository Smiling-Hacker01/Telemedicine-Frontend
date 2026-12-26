import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { PatientProfileForm } from "@/features/patient-profile";

export const metadata: Metadata = { title: "My profile" };

export default function ProfilePage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="My profile" />
      <PatientProfileForm />
    </div>
  );
}
