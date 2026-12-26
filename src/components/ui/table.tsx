import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A plain, scrollable data table. Use DataTable (shared) for pages with loading and empty states. */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cn(
          "w-full border-collapse text-left text-body-sm",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function THead(props: ComponentProps<"thead">) {
  return (
    <thead className="border-b border-border bg-surface-muted/60" {...props} />
  );
}

export function TR({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn("border-b border-border last:border-0", className)}
      {...props}
    />
  );
}

export function TH({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn(
        "h-10 px-4 text-caption font-semibold whitespace-nowrap text-ink-secondary",
        className,
      )}
      {...props}
    />
  );
}

export function TD({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      className={cn("px-4 py-3 align-middle text-ink", className)}
      {...props}
    />
  );
}
