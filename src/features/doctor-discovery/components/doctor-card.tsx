import { CalendarClock, Clock } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import { Money } from "@/components/shared/money";
import { Rating } from "@/components/shared/rating";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Avatar } from "@/components/ui/avatar";
import type { Schema } from "@/lib/api";
import { doctorName } from "@/lib/format";

export function DoctorCard({ doctor }: { doctor: Schema<"DoctorSearchCard"> }) {
  const name = doctorName(doctor);
  const slot = doctor.nextAvailableSlot;
  return (
    <li className="group relative flex flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors hover:border-border-strong/60 max-sm:p-4">
      <div className="flex items-start gap-4">
        <Avatar name={name} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-subtitle font-semibold text-ink">
              <Link
                href={`/doctors/${doctor.id}`}
                className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
              >
                {name}
              </Link>
            </h3>
            <VerifiedBadge verified={doctor.isVerified} />
          </div>
          <p className="text-body-sm text-ink-secondary">
            {doctor.specialties.join(", ") || "General practice"}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Rating rating={doctor.rating} count={doctor.totalReviews} />
            <span className="inline-flex items-center gap-1 text-body-sm text-ink-secondary">
              <Clock className="size-4" aria-hidden />
              {doctor.experienceYears}{" "}
              {doctor.experienceYears === 1 ? "year" : "years"} of practice
            </span>
          </div>
        </div>
      </div>
      {doctor.bio ? (
        <p className="line-clamp-2 text-body-sm text-ink-secondary">
          {doctor.bio}
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-body-sm text-ink-secondary">
          Consultation{" "}
          <Money
            amount={doctor.consultationFee}
            className="font-semibold text-ink"
          />
        </p>
        <p className="inline-flex items-center gap-1.5 text-body-sm text-ink-secondary">
          <CalendarClock className="size-4 text-primary" aria-hidden />
          {slot ? (
            <>
              Next:{" "}
              <DateTime
                value={slot.startTime}
                className="font-medium text-ink"
              />
            </>
          ) : (
            "No open times yet"
          )}
        </p>
      </div>
    </li>
  );
}
