"use client";

import { EyeOff, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DateTime } from "@/components/shared/date-time";
import {
  ClearFilters,
  FilterBar,
  SelectFilter,
} from "@/components/shared/list-filters";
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
import { toast } from "@/components/ui/toaster";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useAdminReviews, useModerateReview, type AdminReview } from "../api";

function ReviewItem({ review: r }: { review: AdminReview }) {
  const moderate = useModerateReview(r.id);
  const [confirm, setConfirm] = useState<"hide" | "show" | null>(null);
  return (
    <li className="flex flex-col gap-2 px-3 py-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={r.rating} />
        <span className="text-body-sm font-medium text-ink">
          {r.authorName}
        </span>
        <span className="text-caption text-ink-tertiary">
          <DateTime value={r.createdAt} style="date" />
          {r.editedAt ? " · edited" : ""}
        </span>
        {r.hidden ? (
          <Badge tone="neutral">
            <EyeOff aria-hidden />
            Hidden
          </Badge>
        ) : null}
        <div className="ml-auto">
          {r.hidden ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirm("show")}
            >
              Show again
            </Button>
          ) : (
            <Button
              variant="danger-ghost"
              size="sm"
              onClick={() => setConfirm("hide")}
            >
              Hide
            </Button>
          )}
        </div>
      </div>
      {r.comment ? (
        <p className="max-w-prose text-body text-ink">{r.comment}</p>
      ) : (
        <p className="text-body-sm text-ink-tertiary">
          Rating only, no comment.
        </p>
      )}
      {r.hidden && r.hiddenReason ? (
        <p className="text-caption text-ink-secondary">
          Hidden because: {r.hiddenReason}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirm === "hide"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Hide this review?"
        description="It disappears from the doctor's profile and stops counting towards their rating. You can show it again later."
        confirmLabel="Hide review"
        tone="danger"
        reason={{
          label: "Reason",
          hint: "Kept in the audit log.",
          minLength: 3,
          maxLength: 500,
        }}
        onConfirm={async (reason) => {
          await moderate.mutateAsync({ hide: true, reason: reason.trim() });
          toast.success("Review hidden.");
        }}
      />
      <ConfirmDialog
        open={confirm === "show"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Show this review again?"
        description="It returns to the doctor's profile and counts towards their rating."
        confirmLabel="Show review"
        onConfirm={async () => {
          await moderate.mutateAsync({ hide: false });
          toast.success("Review is visible again.");
        }}
      />
    </li>
  );
}

/** Patient reviews, with hiding for those that break the rules. */
export function ReviewsModeration() {
  const url = useSearchParamsState();
  const rating = Number(url.get("rating")) || undefined;
  const q = useAdminReviews({
    hidden: url.get("hidden") as "true" | "false" | undefined,
    rating,
    doctorId: url.get("doctorId"),
    page: url.page,
  });
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SelectFilter
          param="hidden"
          label="Visibility"
          options={[
            ["false", "Visible"],
            ["true", "Hidden"],
          ]}
        />
        <SelectFilter
          param="rating"
          label="Rating"
          options={[5, 4, 3, 2, 1].map(
            (n) => [String(n), `${n} ${n === 1 ? "star" : "stars"}`] as const,
          )}
        />
        <ClearFilters params={["hidden", "rating", "doctorId"]} />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No reviews match"
          description="Patients review a doctor after a completed consultation."
        />
      ) : (
        <>
          <Card>
            <ul className="flex flex-col divide-y divide-border">
              {q.data.items.map((r) => (
                <ReviewItem key={r.id} review={r} />
              ))}
            </ul>
          </Card>
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
    </div>
  );
}
