import type { Metadata } from "next";
import {
  CalendarClock,
  FileSignature,
  Stethoscope,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { WelcomeBanner } from "@/components/shared/decor";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { DoctorAgenda } from "@/features/appointments";
import { EmailVerificationNotice } from "@/features/auth";
import { titledDoctor } from "@/lib/format";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Today" };

const EMBLEM = {
  icon: Stethoscope,
  satellites: [CalendarClock, Video, FileSignature, Users, Wallet],
} as const;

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
      <WelcomeBanner
        eyebrow={`Welcome, ${titledDoctor([user.profile?.firstName, user.profile?.lastName].filter(Boolean).join(" "))}`}
        title="Today"
        description="Your consultations, and what comes next."
        emblem={EMBLEM}
        actions={
          doctor ? (
            <>
              <Button asChild variant="inverse" size="lg">
                <Link href="/doctor/schedule">Manage schedule</Link>
              </Button>
              <Button asChild variant="inverse-outline" size="lg">
                <Link href="/doctor/earnings">Earnings</Link>
              </Button>
            </>
          ) : null
        }
      />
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
