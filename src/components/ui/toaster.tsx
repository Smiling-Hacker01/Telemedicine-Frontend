"use client";

import { Toaster as Sonner } from "sonner";

export { toast } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-card !border-border !bg-surface !text-ink !shadow-overlay !font-sans",
          description: "!text-ink-secondary",
          error: "!text-danger",
          success: "!text-success",
        },
      }}
    />
  );
}
