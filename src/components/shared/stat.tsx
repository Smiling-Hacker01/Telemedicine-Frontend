import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One figure with its label. */
export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-card border border-border bg-surface p-4",
        className,
      )}
    >
      <dt className="text-caption text-ink-tertiary">{label}</dt>
      <dd className="text-title font-semibold text-ink tabular">{value}</dd>
      {hint ? (
        <dd className="text-caption font-normal text-ink-secondary">{hint}</dd>
      ) : null}
    </div>
  );
}
