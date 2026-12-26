import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { ScheduleView } from "@/features/schedule";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Schedule" };

export default async function SchedulePage() {
  const user = await requireUser("DOCTOR");
  return (
    <>
      <PageHeader
        title="Schedule"
        description="The times patients can book you."
      />
      {user.doctor ? (
        <ScheduleView
          doctorId={user.doctor.id}
          verified={user.doctor.isVerified}
        />
      ) : (
        <Notice
          title="Set up your profile first"
          action={
            <Button asChild size="sm">
              <Link href="/doctor/profile">Set up profile</Link>
            </Button>
          }
        >
          Your schedule belongs to your doctor profile.
        </Notice>
      )}
    </>
  );
}
