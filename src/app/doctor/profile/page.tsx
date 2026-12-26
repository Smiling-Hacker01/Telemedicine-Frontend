import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { DoctorProfile } from "@/features/doctor-profile";

export const metadata: Metadata = { title: "Profile and verification" };

export default function DoctorProfilePage() {
  return (
    <>
      <PageHeader title="Profile and verification" />
      <DoctorProfile />
    </>
  );
}
