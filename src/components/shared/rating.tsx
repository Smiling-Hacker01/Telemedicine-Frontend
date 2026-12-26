import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** A rating as a number with its count. Doctors without reviews say so instead of showing zero. */
export function Rating({
  rating,
  count,
  className,
}: {
  rating: string | number | null;
  count: number;
  className?: string;
}) {
  if (rating === null || count === 0) {
    return (
      <span className={cn("text-body-sm text-ink-tertiary", className)}>
        No reviews yet
      </span>
    );
  }
  const value = Number(rating).toFixed(1);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-body-sm text-ink",
        className,
      )}
    >
      <Star className="size-4 fill-warning text-warning" aria-hidden />
      <span className="font-semibold tabular">{value}</span>
      <span className="text-ink-tertiary">
        ({count} {count === 1 ? "review" : "reviews"})
      </span>
      <span className="sr-only">out of 5</span>
    </span>
  );
}

/** Five stars for one review. */
export function Stars({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex gap-0.5", className)}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "size-4",
            i <= value ? "fill-warning text-warning" : "text-border-strong",
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}
