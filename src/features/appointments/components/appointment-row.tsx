import { ChevronRight, Headphones, MessageSquare, Video } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { doctorName, fullName } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Consultation } from "../api";

export const TYPE_ICON = {
  VIDEO: Video,
  AUDIO: Headphones,
  CHAT: MessageSquare,
} as const;
export const TYPE_LABEL = {
  VIDEO: "Video",
  AUDIO: "Voice",
  CHAT: "Chat",
} as const;

/** One consultation in a list; shows the other party for the viewer's role. */
export function AppointmentRow({
  c,
  viewer,
  href,
  compact = false,
}: {
  c: Consultation;
  viewer: "PATIENT" | "DOCTOR";
  href: string;
  /** For narrow columns: leaves out the booking reference. */
  compact?: boolean;
}) {
  const other =
    viewer === "PATIENT"
      ? doctorName(c.doctor)
      : fullName(c.patient, "Patient");
  const Icon = TYPE_ICON[c.consultationType];
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-4 rounded-card px-3 py-3.5 hover:bg-surface-muted/70 sm:px-4"
      >
        <Avatar name={other} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-medium text-ink">{other}</span>
          <span className="flex flex-wrap items-center gap-x-2 text-body-sm text-ink-secondary">
            <DateTime value={c.scheduledStartTime} />
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <Icon className="size-3.5" aria-hidden />
              {TYPE_LABEL[c.consultationType]}
            </span>
            <span aria-hidden className={compact ? "hidden" : "max-sm:hidden"}>
              ·
            </span>
            <span
              className={cn(
                "font-mono text-caption",
                compact ? "hidden" : "max-sm:hidden",
              )}
            >
              {c.bookingReference}
            </span>
          </span>
        </div>
        <StatusBadge kind="consultation" status={c.status} />
        <ChevronRight
          className="size-4 shrink-0 text-ink-tertiary max-sm:hidden"
          aria-hidden
        />
      </Link>
    </li>
  );
}
