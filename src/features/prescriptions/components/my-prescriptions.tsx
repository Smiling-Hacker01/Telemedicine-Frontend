"use client";

import { ChevronRight, FileText } from "lucide-react";
import Link from "next/link";
import { DateTime } from "@/components/shared/date-time";
import { titledDoctor } from "@/lib/format";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useMyPrescriptions } from "../api";

export function MyPrescriptions() {
  const url = useSearchParamsState();
  const list = useMyPrescriptions(url.page);
  return (
    <Card className="p-1 sm:p-2">
      {list.isPending ? (
        <ListSkeleton rows={4} className="p-2" />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No prescriptions yet"
          description="After a consultation, your doctor's prescription appears here."
        />
      ) : (
        <>
          <ul className="divide-y divide-border">
            {list.data.items.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/patient/prescriptions/${e.consultationId}`}
                  className="flex items-center gap-4 rounded-card px-3 py-3.5 hover:bg-surface-muted/70 sm:px-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary">
                    <FileText className="size-5" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-ink">
                      {e.prescription?.diagnosis ?? "Prescription"}
                    </span>
                    <span className="text-body-sm text-ink-secondary">
                      {titledDoctor(e.doctorName)} ·{" "}
                      <DateTime value={e.createdAt} style="date" />
                    </span>
                  </div>
                  {e.version > 1 ? (
                    <Badge tone="info">v{e.version}</Badge>
                  ) : null}
                  <ChevronRight
                    className="size-4 text-ink-tertiary"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
          <div className="px-3">
            <Pagination
              meta={list.data.meta}
              onPage={(page) => url.set({ page })}
            />
          </div>
        </>
      )}
    </Card>
  );
}
