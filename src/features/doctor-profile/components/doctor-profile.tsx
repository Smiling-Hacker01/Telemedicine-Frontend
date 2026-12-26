"use client";

import Link from "next/link";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useOwnDoctorProfile } from "../api";
import { PracticeForm } from "./practice-form";
import { VerificationPanel } from "./verification-panel";

/** The doctor's own profile: practice details first, then verification. */
export function DoctorProfile() {
  const q = useOwnDoctorProfile();
  if (q.isPending) return <ListSkeleton rows={5} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const doctor = q.data;
  if (!doctor) {
    return (
      <div className="flex max-w-3xl flex-col gap-5">
        <Notice title="Two steps before patients can book you">
          First tell us about your practice. Then send your registration
          documents for verification.
        </Notice>
        <PracticeForm doctor={null} />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
      <div className="flex flex-col gap-5">
        <PracticeForm doctor={doctor} />
        {doctor.isVerified ? (
          <Button asChild variant="secondary" className="self-start">
            <Link href={`/doctors/${doctor.id}`}>See your public profile</Link>
          </Button>
        ) : null}
      </div>
      <VerificationPanel doctor={doctor} />
    </div>
  );
}
