"use client";

import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DateTime } from "@/components/shared/date-time";
import { Pagination } from "@/components/shared/pagination";
import { Stars } from "@/components/shared/rating";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useMyReviews, type MyReview } from "../api";
import { ReviewDialog } from "./review-dialog";

export function MyReviews() {
  const url = useSearchParamsState();
  const list = useMyReviews(url.page);
  const [editing, setEditing] = useState<MyReview | null>(null);
  return (
    <Card className="p-2 sm:p-4">
      {list.isPending ? (
        <ListSkeleton rows={3} />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No reviews yet"
          description="After a completed consultation you can review the doctor from the appointment page."
        />
      ) : (
        <>
          <ul className="divide-y divide-border">
            {list.data.items.map((r) => {
              const editable =
                !r.hidden && new Date(r.editableUntil).getTime() > Date.now();
              return (
                <li key={r.id} className="flex flex-col gap-2 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars value={r.rating} />
                    <span className="text-caption font-normal text-ink-tertiary">
                      <DateTime value={r.createdAt} style="date" />
                      {r.editedAt ? " · edited" : ""}
                    </span>
                  </div>
                  {r.comment ? (
                    <p className="text-body text-ink">{r.comment}</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    {r.hidden ? (
                      <Badge tone="warning">
                        Hidden{r.hiddenReason ? `: ${r.hiddenReason}` : ""}
                      </Badge>
                    ) : null}
                    <Link
                      href={`/patient/appointments/${r.consultationId}`}
                      className="text-body-sm font-medium text-primary hover:underline"
                    >
                      View appointment
                    </Link>
                    {editable ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(r)}
                      >
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination
            meta={list.data.meta}
            onPage={(page) => url.set({ page })}
          />
        </>
      )}
      {editing ? (
        <ReviewDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          consultationId={editing.consultationId}
          doctorName="your doctor"
          existing={editing}
        />
      ) : null}
    </Card>
  );
}
