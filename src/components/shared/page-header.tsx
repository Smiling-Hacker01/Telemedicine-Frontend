import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Backdrop } from "./decor";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** The page's one primary action (and optional secondary ones). */
  actions?: ReactNode;
  back?: { href: string; label: string };
  className?: string;
}

/** "‹ All doctors": the way back to the list a page came from. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1 rounded-control text-body-sm text-ink-secondary hover:text-ink"
    >
      <ChevronLeft className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "relative isolate mb-6 flex flex-col gap-3 overflow-hidden rounded-[20px] border border-border bg-surface/70 px-5 py-6 shadow-float sm:px-8 sm:py-7",
        className,
      )}
    >
      <Backdrop />
      {back ? <BackLink {...back} /> : null}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-title-lg font-semibold tracking-tight text-ink sm:text-[1.75rem] sm:leading-[2.25rem]">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-body text-ink-secondary">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
