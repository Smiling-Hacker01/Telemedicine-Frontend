"use client";

import { BellOff, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { DateTime } from "@/components/shared/date-time";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toaster";
import { errorMessage, type Schema } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { cn } from "@/lib/utils";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "../api";
import { notificationHref } from "../lib";
import { FilterTabs } from "@/components/shared/filter-tabs";

export function NotificationInbox() {
  const router = useRouter();
  const url = useSearchParamsState();
  const unreadOnly = url.get("show") === "unread";
  const list = useNotifications(url.page, unreadOnly);
  const { data: unread = 0 } = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  async function open(n: Schema<"Notification">) {
    const href = notificationHref(n);
    if (!n.read) markRead.mutate(n.id);
    if (href) router.push(href);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 pt-2 sm:px-5">
        <FilterTabs
          label="Show"
          className="border-0"
          value={unreadOnly ? "unread" : "all"}
          options={[
            { value: "all", label: "All" },
            {
              value: "unread",
              label: `Unread${unread > 0 ? ` (${unread})` : ""}`,
            },
          ]}
          onChange={(v) => url.set({ show: v === "unread" ? "unread" : null })}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={unread === 0}
          loading={markAll.isPending}
          onClick={() =>
            markAll.mutate(undefined, {
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
        >
          <CheckCheck aria-hidden />
          Mark all as read
        </Button>
      </div>
      <div className="px-4 py-2 sm:px-5">
        {list.isPending ? (
          <ListSkeleton rows={5} className="py-3" />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title={unreadOnly ? "You're all caught up" : "No notifications yet"}
            description="Booking confirmations, payment receipts and reminders will appear here."
          />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {list.data.items.map((n) => {
                const href = notificationHref(n);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => open(n)}
                      disabled={!href && n.read}
                      className="flex w-full items-start gap-3 py-3.5 text-left disabled:cursor-default"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-2 size-2 shrink-0 rounded-full",
                          n.read ? "bg-transparent" : "bg-primary",
                        )}
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span
                          className={cn(
                            "text-body text-ink",
                            !n.read && "font-semibold",
                          )}
                        >
                          {n.title}
                          {!n.read ? (
                            <span className="sr-only"> (unread)</span>
                          ) : null}
                        </span>
                        <span className="text-body-sm text-ink-secondary">
                          {n.body}
                        </span>
                        <span
                          className="text-caption font-normal text-ink-tertiary"
                          title={n.createdAt}
                        >
                          {relativeTime(n.createdAt)} ·{" "}
                          <DateTime value={n.createdAt} style="datetime" />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Pagination
              meta={list.data.meta}
              onPage={(page) => url.set({ page })}
            />
          </>
        )}
      </div>
    </Card>
  );
}
