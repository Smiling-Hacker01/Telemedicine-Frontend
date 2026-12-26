import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { PatientAgenda } from "@/features/appointments";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Home" };

export default async function PatientHome({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const user = await requireUser("PATIENT");
  const { welcome } = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-lg font-semibold text-ink">
            {user.profile?.firstName
              ? `Hello, ${user.profile.firstName}`
              : "Hello"}
          </h1>
          <p className="text-body text-ink-secondary">
            Your appointments and prescriptions, in one place.
          </p>
        </div>
        <Button asChild>
          <Link href="/doctors">Book a consultation</Link>
        </Button>
      </div>
      {welcome ? (
        <Notice tone="success" title="Welcome to Divish Telemedicine">
          We sent a link to {user.email}. Confirm your email address to start
          booking.
        </Notice>
      ) : null}
      <PatientAgenda />
    </div>
  );
}
