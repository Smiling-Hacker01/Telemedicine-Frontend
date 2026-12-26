import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/shared/page-header";
import { BookFromProfile } from "@/features/booking";
import { DoctorHeader, DoctorReviews } from "@/features/doctor-discovery";
import {
  getDoctor,
  getDoctorReviews,
} from "@/features/doctor-discovery/server";
import { doctorName } from "@/lib/format";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviews?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doctor = await getDoctor((await params).id);
  if (!doctor) return { title: "Doctor not found" };
  return {
    title: doctorName(doctor),
    description: `${doctorName(doctor)}: ${doctor.specialties.join(", ")}. Book an online consultation.`,
  };
}

export default async function DoctorPage({ params, searchParams }: Props) {
  const { id } = await params;
  const page = Math.max(1, Number((await searchParams).reviews) || 1);
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const reviews = await getDoctorReviews(id, page);
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6">
      {/* The doctor's name in DoctorHeader is the page's one h1. */}
      <div className="mb-5">
        <BackLink href="/doctors" label="All doctors" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <DoctorHeader doctor={doctor} />
          <DoctorReviews doctorId={id} reviews={reviews} />
        </div>
        <BookFromProfile doctorId={id} bookable={doctor.isVerified} />
      </div>
    </div>
  );
}
