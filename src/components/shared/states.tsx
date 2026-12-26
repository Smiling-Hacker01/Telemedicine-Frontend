/** Loading, empty, error and notice states. Server-safe: no hooks, so Server Components can pass icons. */
import {
  AlertTriangle,
  type LucideIcon,
  RotateCcw,
  WifiOff,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Says why there is nothing here and what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-muted text-ink-tertiary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-subtitle font-semibold text-ink">{title}</p>
        {description ? (
          <p className="text-body-sm text-ink-secondary">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

/** What went wrong, a way to try again, and the reference support needs. */
export function ErrorState({
  error,
  onRetry,
  title,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  className?: string;
}) {
  const api = isApiError(error) ? error : null;
  const offline = api?.isNetwork;
  const Icon = offline ? WifiOff : AlertTriangle;
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-danger-tint text-danger">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        <p className="text-subtitle font-semibold text-ink">
          {title ?? (offline ? "You seem to be offline" : "This didn't load")}
        </p>
        <p className="text-body-sm text-ink-secondary">
          {api?.detail ?? "Something went wrong. Please try again."}
        </p>
        {api?.correlationId ? (
          <p className="mt-1 text-caption text-ink-tertiary">
            Reference <span className="font-mono">{api.correlationId}</span>
          </p>
        ) : null}
      </div>
      {onRetry && (!api || api.isRetryable || api.status === 0) ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/** A list-shaped placeholder. */
export function ListSkeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col gap-3", className)}
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-card" />
      ))}
    </div>
  );
}

/** A one-line notice inside a page (not a toast). */
export function Notice({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-info/25 bg-info-tint text-info",
    warning: "border-warning/25 bg-warning-tint text-warning",
    danger: "border-danger/25 bg-danger-tint text-danger",
    success: "border-success/25 bg-success-tint text-success",
  } as const;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-card border px-4 py-3",
        tones[tone],
        className,
      )}
      role={tone === "danger" ? "alert" : "status"}
    >
      <div className="flex min-w-0 flex-col gap-0.5 text-body-sm">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-ink-secondary">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}
