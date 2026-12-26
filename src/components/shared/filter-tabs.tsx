"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FilterTab<V extends string> {
  value: V;
  label: ReactNode;
}

/**
 * Looks like tabs, but filters one list rather than switching panels, so it
 * is a group of toggle buttons (aria-pressed). ARIA tabs would need a panel
 * per tab, which a filtered list doesn't have.
 */
export function FilterTabs<V extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** What the buttons filter, for screen readers (e.g. "Filter by status"). */
  label: string;
  value: V;
  options: readonly FilterTab<V>[];
  onChange: (value: V) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-border",
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => !active && onChange(o.value)}
            className={cn(
              "-mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-body-sm font-medium whitespace-nowrap text-ink-secondary hover:text-ink",
              "rounded-t-control focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary",
              active && "border-primary text-primary hover:text-primary",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
