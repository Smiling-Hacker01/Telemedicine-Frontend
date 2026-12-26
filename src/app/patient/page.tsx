import type { Metadata } from "next";
import Link from "next/link";
import { WelcomeBanner } from "@/components/shared/decor";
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
      <WelcomeBanner
        eyebrow="Your health, online"
        title={
          user.profile?.firstName ? `Hello, ${user.profile.firstName}` : "Hello"
        }
        description="Your appointments and prescriptions, in one place."
        actions={
          <>
            <Button asChild variant="inverse" size="lg">
              <Link href="/doctors">Book a consultation</Link>
            </Button>
            <Button asChild variant="inverse-outline" size="lg">
              <Link href="/patient/prescriptions">My prescriptions</Link>
            </Button>
          </>
        }
      />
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
