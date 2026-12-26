"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useUnreadCount } from "../api";

export function NotificationBell({ className }: { className?: string }) {
  const { data: unread = 0 } = useUnreadCount();
  const label =
    unread > 0 ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Tooltip content="Notifications">
      <Link
        href="/notifications"
        aria-label={label}
        className={cn(
          "relative flex size-10 items-center justify-center rounded-control text-ink-secondary hover:bg-surface-muted hover:text-ink",
          className,
        )}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 ? (
          <span
            aria-hidden
            className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] leading-[18px] font-semibold text-white tabular"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </Link>
    </Tooltip>
  );
}
