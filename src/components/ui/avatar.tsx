import { cn } from "@/lib/utils";

/** Two letters from a person's name. The backend stores no photos, so every avatar is initials. */
export function initialsOf(name: string): string {
  const parts = name
    .trim()
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

const sizes = {
  sm: "size-8 text-caption",
  md: "size-10 text-body-sm",
  lg: "size-14 text-subtitle",
} as const;

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-primary-tint font-semibold text-primary select-none",
        sizes[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
