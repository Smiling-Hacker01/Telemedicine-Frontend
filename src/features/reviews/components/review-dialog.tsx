"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useSaveReview, type MyReview } from "../api";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Write or edit a review. Edits are allowed for 7 days (the backend enforces it). */
export function ReviewDialog({
  open,
  onOpenChange,
  consultationId,
  doctorName,
  existing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  consultationId: string;
  doctorName: string;
  existing?: MyReview | null;
}) {
  const save = useSaveReview(consultationId);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (rating < 1) return setError("Choose a rating from 1 to 5 stars.");
    setError(null);
    try {
      await save.mutateAsync({
        id: existing?.id,
        rating,
        comment: comment.trim(),
      });
      toast.success(
        existing ? "Review updated." : "Thank you. Your review is published.",
      );
      onOpenChange(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader
          title={existing ? "Edit your review" : `Review ${doctorName}`}
          description="Your first name and last initial are shown with the review."
        />
        <fieldset>
          <legend className="mb-2 text-body-sm font-medium text-ink">
            Rating
          </legend>
          <div
            role="radiogroup"
            aria-label="Rating"
            className="flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} ${n === 1 ? "star" : "stars"}, ${LABELS[n]}`}
                onClick={() => setRating(n)}
                className="flex size-10 items-center justify-center rounded-control hover:bg-surface-muted"
              >
                <Star
                  className={cn(
                    "size-7",
                    n <= rating
                      ? "fill-warning text-warning"
                      : "text-border-strong",
                  )}
                  aria-hidden
                />
              </button>
            ))}
            <span className="ml-2 text-body-sm text-ink-secondary">
              {LABELS[rating]}
            </span>
          </div>
        </fieldset>
        <Field label="What went well, or could be better?" optional>
          {(c) => (
            <Textarea
              {...c}
              rows={4}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          )}
        </Field>
        <FormError message={error} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} loading={save.isPending}>
            {existing ? "Save changes" : "Publish review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
