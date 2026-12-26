import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { DoctorAgenda } from "@/features/appointments";
import { EmailVerificationNotice } from "@/features/auth";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Today" };

export default async function DoctorHome({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const user = await requireUser("DOCTOR");
  const { welcome } = await searchParams;
  const doctor = user.doctor;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-lg font-semibold text-ink">Today</h1>
          <p className="text-body text-ink-secondary">
            Your consultations, and what comes next.
          </p>
        </div>
        {doctor ? (
          <Button asChild variant="secondary">
            <Link href="/doctor/schedule">Manage schedule</Link>
          </Button>
        ) : null}
      </div>
      {welcome ? (
        <Notice tone="success" title="Welcome to Divish Telemedicine">
          We sent a link to {user.email}. Confirm your email address, then set
          up your practice.
        </Notice>
      ) : null}
      {!user.emailVerified && !welcome ? (
        <EmailVerificationNotice
          email={user.email}
          reason="You need it to send your registration for verification."
        />
      ) : null}
      {!doctor ? (
        <Notice
          tone="warning"
          title="Set up your practice"
          action={
            <Button asChild size="sm">
              <Link href="/doctor/profile">Set up profile</Link>
            </Button>
          }
        >
          Add your licence, specialties and fee. Patients can find you once you
          are verified.
        </Notice>
      ) : !doctor.isVerified ? (
        <Notice
          tone="warning"
          title="Patients can't book you yet"
          action={
            <Button asChild size="sm">
              <Link href="/doctor/profile">Verify registration</Link>
            </Button>
          }
        >
          Send your registration documents. We check them, usually within two
          working days.
        </Notice>
      ) : null}
      {doctor ? <DoctorAgenda /> : null}
    </div>
  );
}
