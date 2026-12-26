import { cn } from "@/lib/utils";
import { site } from "@/config/site";

/** The mark: a "d" whose bowl carries a pulse line. One colour, inherits `currentColor`. */
export function LogoMark({
  className,
  inverted,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const stroke = inverted ? "var(--color-primary)" : "white";
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-7", className)}
      fill="none"
      aria-hidden
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        className={inverted ? "fill-white" : "fill-primary"}
      />
      <path
        d="M21.5 6.5v19"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M21.5 13.2a6.8 6.8 0 1 0 0 9.6"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.6 18h2.6l1.5-3 2 6 1.5-3h2.3"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  compact,
  inverted,
}: {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        inverted ? "text-white" : "text-ink",
        className,
      )}
    >
      <LogoMark inverted={inverted} />
      {compact ? (
        <span className="sr-only">{site.name}</span>
      ) : (
        <span className="text-subtitle leading-none font-semibold tracking-tight">
          Divish
          <span
            className={cn(
              "font-normal",
              inverted ? "text-white/80" : "text-ink-secondary",
            )}
          >
            {" "}
            Telemedicine
          </span>
        </span>
      )}
    </span>
  );
}
