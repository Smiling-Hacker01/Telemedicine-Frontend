import { Clock, MessageSquareText } from "lucide-react";
import { DateTime } from "@/components/shared/date-time";
import { Money } from "@/components/shared/money";
import { PageLinks } from "@/components/shared/page-links";
import { Rating, Stars } from "@/components/shared/rating";
import { EmptyState } from "@/components/shared/states";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Paged, Schema } from "@/lib/api";
import { doctorName, fullName } from "@/lib/format";

export function DoctorHeader({ doctor }: { doctor: Schema<"PublicDoctor"> }) {
  return (
    <Card className="overflow-hidden">
      <div
        aria-hidden
        className="h-24 bg-[radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1px),linear-gradient(120deg,var(--color-primary),#2a9d8f_60%,#e9b872)] bg-[size:18px_18px,auto]"
      />
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar
          name={fullName(doctor)}
          size="lg"
          className="-mt-14 size-20 text-title ring-4 ring-surface"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-title-lg font-semibold text-ink">
              {doctorName(doctor)}
            </h1>
            <VerifiedBadge verified={doctor.isVerified} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {doctor.specialties.map((s) => (
              <Badge key={s} tone="primary">
                {s}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
            <Rating rating={doctor.rating} count={doctor.totalReviews} />
            <span className="inline-flex items-center gap-1 text-body-sm text-ink-secondary">
              <Clock className="size-4" aria-hidden />
              {doctor.experienceYears} years of practice
            </span>
            <span className="text-body-sm text-ink-secondary">
              Fee{" "}
              <Money
                amount={doctor.consultationFee}
                className="font-semibold text-ink"
              />{" "}
              per consultation
            </span>
          </div>
        </div>
      </CardContent>
      {doctor.bio ? (
        <CardContent className="border-t border-border pt-4">
          <h2 className="mb-1 text-body-sm font-semibold text-ink">About</h2>
          <p className="text-body whitespace-pre-line text-ink-secondary">
            {doctor.bio}
          </p>
        </CardContent>
      ) : null}
    </Card>
  );
}

export function DoctorReviews({
  doctorId,
  reviews,
}: {
  doctorId: string;
  reviews: Paged<Schema<"PublicReview">>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle id="reviews">Patient reviews</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        {reviews.items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="No reviews yet"
            description="Patients can review a doctor after a completed consultation."
            className="py-8"
          />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {reviews.items.map((r) => (
                <li key={r.id} className="flex flex-col gap-1.5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars value={r.rating} />
                    <span className="text-caption font-normal text-ink-tertiary">
                      <DateTime value={r.createdAt} style="date" />
                      {r.edited ? " · edited" : ""}
                    </span>
                  </div>
                  {r.comment ? (
                    <p className="text-body text-ink">{r.comment}</p>
                  ) : null}
                  <p className="text-caption font-normal text-ink-secondary">
                    {r.authorName}
                  </p>
                </li>
              ))}
            </ul>
            <PageLinks
              meta={reviews.meta}
              hrefFor={(page) => `/doctors/${doctorId}?reviews=${page}#reviews`}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
