"use client";

import { BadgeCheck, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { doctorName } from "@/lib/format";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useVerificationQueue, type VerificationStatus } from "../api";
import { FilterTabs } from "@/components/shared/filter-tabs";

const TABS: ReadonlyArray<readonly [VerificationStatus, string]> = [
  ["SUBMITTED", "Waiting for review"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
  ["DRAFT", "Not sent yet"],
];

const EMPTY: Record<VerificationStatus, string> = {
  SUBMITTED: "Nothing is waiting for review.",
  APPROVED: "No approved requests yet.",
  REJECTED: "No rejected requests.",
  DRAFT: "No doctor has an unsent request.",
};

/** Doctors' verification requests, oldest waiting first. */
export function VerificationQueue() {
  const url = useSearchParamsState();
  const raw = url.get("status");
  const status: VerificationStatus = TABS.some(([s]) => s === raw)
    ? (raw as VerificationStatus)
    : "SUBMITTED";
  const doctorId = url.get("doctorId");
  const q = useVerificationQueue(status, url.page, doctorId);

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs
        label="Filter by status"
        value={status}
        options={TABS.map(([v, l]) => ({ value: v, label: l }))}
        onChange={(v) => url.set({ status: v === "SUBMITTED" ? null : v })}
      />
      {doctorId ? (
        <div className="flex items-center gap-2 text-body-sm text-ink-secondary">
          Showing one doctor&apos;s requests.
          <Button
            variant="ghost"
            size="sm"
            onClick={() => url.set({ doctorId: null })}
          >
            <X aria-hidden />
            Show everyone
          </Button>
        </div>
      ) : null}
      {q.isPending ? (
        <ListSkeleton rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title={EMPTY[status]}
          description="Doctors send their registration and documents from their profile."
        />
      ) : (
        <>
          <Card className="p-1 sm:p-2">
            <ul className="flex flex-col">
              {q.data.items.map((r) => {
                const name = doctorName(r.doctor);
                return (
                  <li key={r.id}>
                    <Link
                      href={`/admin/verifications/${r.id}`}
                      className="flex items-center gap-4 rounded-card px-3 py-3 hover:bg-surface-muted/70"
                    >
                      <Avatar name={name} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-medium text-ink">
                          {name}
                        </span>
                        <span className="truncate text-body-sm text-ink-secondary">
                          {r.doctor.email} ·{" "}
                          <span className="font-mono text-caption">
                            {r.licenseNumber ?? r.doctor.currentLicenseNumber}
                          </span>
                        </span>
                      </div>
                      <span className="text-caption text-ink-tertiary max-sm:hidden">
                        {r.submittedAt ? (
                          <>
                            Sent <DateTime value={r.submittedAt} style="date" />
                          </>
                        ) : (
                          <>
                            Started{" "}
                            <DateTime value={r.createdAt} style="date" />
                          </>
                        )}
                      </span>
                      <StatusBadge kind="verification" status={r.status} />
                      <ChevronRight
                        className="size-4 shrink-0 text-ink-tertiary max-sm:hidden"
                        aria-hidden
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
    </div>
  );
}
