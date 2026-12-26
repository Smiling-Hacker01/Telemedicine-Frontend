"use client";

import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A panel that slides in from an edge: navigation on small screens, filters, detail views. */
export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;

const sides = {
  left: "inset-y-0 left-0 h-full w-[min(20rem,85vw)] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
  right:
    "inset-y-0 right-0 h-full w-[min(28rem,92vw)] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
  bottom:
    "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-card data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
} as const;

export function SheetContent({
  side = "right",
  title,
  description,
  className,
  children,
  ...props
}: ComponentProps<typeof D.Content> & {
  side?: keyof typeof sides;
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <D.Content
        className={cn(
          "fixed z-50 flex flex-col overflow-y-auto bg-surface shadow-overlay data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:duration-300",
          sides[side],
          className,
        )}
        {...props}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="flex flex-col gap-1">
            <D.Title className="text-subtitle font-semibold text-ink">
              {title}
            </D.Title>
            <D.Description
              className={
                description ? "text-body-sm text-ink-secondary" : "sr-only"
              }
            >
              {description ?? title}
            </D.Description>
          </div>
          <D.Close
            className="rounded-control p-1 text-ink-tertiary hover:bg-surface-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden />
          </D.Close>
        </div>
        <div className="flex-1 px-5 py-4">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
