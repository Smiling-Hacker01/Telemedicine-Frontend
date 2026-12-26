import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { PageMeta } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Pagination as plain links, for server-rendered lists. */
export function PageLinks({
  meta,
  hrefFor,
}: {
  meta: PageMeta;
  hrefFor: (page: number) => string;
}) {
  if (meta.totalPages <= 1) return null;
  const link =
    "inline-flex h-9 items-center gap-1 rounded-control border border-border-strong/60 bg-surface px-3 text-body-sm font-medium text-ink hover:bg-surface-muted";
  const off = "pointer-events-none opacity-50";
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-3 pt-6"
    >
      <p className="text-body-sm text-ink-secondary tabular">
        Page {meta.page} of {meta.totalPages}
      </p>
      <div className="flex gap-2">
        <Link
          href={hrefFor(meta.page - 1)}
          className={cn(link, meta.page <= 1 && off)}
          aria-disabled={meta.page <= 1}
          tabIndex={meta.page <= 1 ? -1 : undefined}
        >
          <ChevronLeft className="size-4" aria-hidden />
          Previous
        </Link>
        <Link
          href={hrefFor(meta.page + 1)}
          className={cn(link, meta.page >= meta.totalPages && off)}
          aria-disabled={meta.page >= meta.totalPages}
          tabIndex={meta.page >= meta.totalPages ? -1 : undefined}
        >
          Next
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </nav>
  );
}
