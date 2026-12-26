"use client";

import { MessageSquarePlus, Pencil } from "lucide-react";
import { useState } from "react";
import { Stars } from "@/components/shared/rating";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReviewFor } from "../api";
import { ReviewDialog } from "./review-dialog";

/** On a completed appointment: write a review, or show (and edit) the one written. */
export function ReviewAction({
  consultationId,
  doctorName,
}: {
  consultationId: string;
  doctorName: string;
}) {
  const review = useReviewFor(consultationId, true);
  const [open, setOpen] = useState(false);
  if (review.isPending) return <Skeleton className="h-9 w-40" />;
  const r = review.data;
  const editable =
    r && !r.hidden && new Date(r.editableUntil).getTime() > Date.now();
  return (
    <div className="flex flex-wrap items-center gap-3">
      {r ? (
        <>
          <Stars value={r.rating} />
          {r.hidden ? (
            <span className="text-body-sm text-ink-secondary">
              Hidden by moderators{r.hiddenReason ? `: ${r.hiddenReason}` : ""}
            </span>
          ) : null}
          {editable ? (
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
              <Pencil aria-hidden />
              Edit review
            </Button>
          ) : null}
        </>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          <MessageSquarePlus aria-hidden />
          Write a review
        </Button>
      )}
      {open ? (
        <ReviewDialog
          open={open}
          onOpenChange={setOpen}
          consultationId={consultationId}
          doctorName={doctorName}
          existing={r}
        />
      ) : null}
    </div>
  );
}
