import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** A message for the whole form, announced when it appears. */
export function FormError({
  message,
  className,
}: {
  message: string | null | undefined;
  className?: string;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-2 rounded-control border border-danger/25 bg-danger-tint px-3 py-2.5 text-body-sm text-danger",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}
