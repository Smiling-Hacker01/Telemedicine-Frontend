import { ArrowRight, BadgeCheck, Briefcase, Star } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import { Money } from "@/components/shared/money";
import { Avatar } from "@/components/ui/avatar";
import type { Schema } from "@/lib/api";
import { doctorName } from "@/lib/format";
import { cn } from "@/lib/utils";

/** How many specialties fit as chips before the rest fold into "+N". */
const SHOWN_SPECIALTIES = 2;

/**
 * One doctor in a list. Every card has the same bands (who, numbers, bio,
 * booking) so a row of cards lines up whatever each doctor has filled in.
 */
export function DoctorCard({ doctor }: { doctor: Schema<"DoctorSearchCard"> }) {
  const name = doctorName(doctor);
  const slot = doctor.nextAvailableSlot;
  const specialties = doctor.specialties.length
    ? doctor.specialties
    : ["General practice"];
  const shown = specialties.slice(0, SHOWN_SPECIALTIES);
  const hidden = specialties.slice(SHOWN_SPECIALTIES);
  const reviewed = doctor.rating !== null && doctor.totalReviews > 0;

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-[0_1px_2px_rgb(16_24_20/0.04)] transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_32px_-12px_rgb(16_24_20/0.18)] motion-reduce:hover:translate-y-0">
      <div className="flex flex-1 flex-col gap-4 p-5 max-sm:p-4">
        <div className="flex items-center gap-3.5">
          <Avatar name={name} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1.5 text-subtitle font-semibold text-ink">
              <Link
                href={`/doctors/${doctor.id}`}
                className="truncate after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
              >
                {name}
              </Link>
              {doctor.isVerified ? (
                <span
                  className="inline-flex shrink-0"
                  title="Licence and documents checked by Divish"
                >
                  <BadgeCheck
                    className="size-[18px] fill-success text-surface"
                    aria-hidden
                  />
                  <span className="sr-only">Verified</span>
                </span>
              ) : null}
            </h3>
            <ul
              className="mt-1.5 flex min-w-0 gap-1.5"
              aria-label="Specialties"
            >
              {shown.map((s, i) => (
                <li
                  key={s}
                  title={s}
                  className={cn(
                    "rounded-full bg-primary-tint px-2.5 py-0.5 text-caption font-medium text-primary",
                    i === 0 ? "shrink-0" : "min-w-0 truncate",
                  )}
                >
                  {s}
                </li>
              ))}
              {hidden.length ? (
                <li
                  className="shrink-0 rounded-full bg-surface-muted px-2.5 py-0.5 text-caption font-medium text-ink-secondary"
                  title={hidden.join(", ")}
                >
                  <span aria-hidden>+{hidden.length}</span>
                  <span className="sr-only">{hidden.join(", ")}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <dl className="flex items-center gap-4 text-body-sm">
          <div>
            <dt className="sr-only">Rating</dt>
            {reviewed ? (
              <dd className="flex items-center gap-1">
                <Star
                  className="size-4 fill-warning text-warning"
                  aria-hidden
                />
                <span className="font-semibold text-ink tabular">
                  {Number(doctor.rating).toFixed(1)}
                </span>
                <span className="text-ink-tertiary">
                  ({doctor.totalReviews}
                  <span className="sr-only">
                    {doctor.totalReviews === 1 ? " review" : " reviews"}
                  </span>
                  )
                </span>
              </dd>
            ) : (
              <dd className="flex items-center gap-1 text-ink-tertiary">
                <Star className="size-4" aria-hidden />
                No reviews yet
              </dd>
            )}
          </div>
          <span className="h-4 w-px bg-border" aria-hidden />
          <div>
            <dt className="sr-only">Experience</dt>
            <dd className="flex items-center gap-1.5 text-ink-secondary">
              <Briefcase className="size-4 text-ink-tertiary" aria-hidden />
              <span>
                <span className="font-semibold text-ink tabular">
                  {doctor.experienceYears}
                </span>{" "}
                {doctor.experienceYears === 1 ? "year" : "years"} experience
              </span>
            </dd>
          </div>
        </dl>

        {/* Two lines kept even without a bio, so the footers line up. */}
        <p className="line-clamp-2 min-h-[2lh] text-body-sm text-ink-secondary">
          {doctor.bio}
        </p>
      </div>

      <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-t border-border bg-surface-muted/50 px-5 py-3.5 max-sm:px-4">
        <div>
          <dt className="text-caption text-ink-tertiary">Consultation</dt>
          <dd className="text-subtitle font-semibold text-ink">
            <Money amount={doctor.consultationFee} />
          </dd>
        </div>
        <div className="min-w-0 border-l border-border pl-4">
          <dt className="text-caption text-ink-tertiary">Next available</dt>
          <dd className="truncate text-body-sm font-medium text-ink">
            {slot ? (
              <DateTime value={slot.startTime} />
            ) : (
              <span className="font-normal text-ink-tertiary">
                No open times yet
              </span>
            )}
          </dd>
        </div>
        <span
          className="flex size-9 items-center justify-center rounded-full bg-surface text-primary ring-1 ring-border transition-colors group-hover:bg-primary group-hover:text-on-primary group-hover:ring-primary"
          aria-hidden
        >
          <ArrowRight className="size-4" />
        </span>
      </dl>
    </li>
  );
}
