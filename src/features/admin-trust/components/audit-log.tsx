"use client";

import { Download, ScrollText } from "lucide-react";
import { useState } from "react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import {
  ClearFilters,
  DateFilter,
  FilterBar,
  SearchFilter,
  SelectFilter,
} from "@/components/shared/list-filters";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { addDays, fullName, humanize, titledDoctor } from "@/lib/format";
import { dayEndIso, dayStartIso } from "@/lib/time-series";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { auditExportHref, useAuditLog, type AuditEntry } from "../api";

const MAX_EXPORT_DAYS = 366;

function actor(e: AuditEntry): string {
  if (!e.user) return e.actorRole ? humanize(e.actorRole) : "System";
  const person = fullName(e.user.profile, "");
  const name =
    person && e.actorRole === "DOCTOR" ? titledDoctor(person) : person;
  return name ? `${name} (${e.user.email})` : e.user.email;
}

function EntrySheet({
  entry: e,
  onClose,
}: {
  entry: AuditEntry;
  onClose: () => void;
}) {
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" title={humanize(e.action)} description={e.id}>
        <div className="flex flex-col gap-5 pb-6">
          <StatusBadge kind="outcome" status={e.outcome} />
          <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-3 text-body-sm">
            <dt className="text-ink-tertiary">When</dt>
            <dd className="text-ink">
              <DateTime value={e.timestamp} showZone />
            </dd>
            <dt className="text-ink-tertiary">Who</dt>
            <dd className="break-words text-ink">{actor(e)}</dd>
            <dt className="text-ink-tertiary">Resource</dt>
            <dd className="break-all text-ink">
              {e.resourceType}
              {e.resourceId ? (
                <span className="block font-mono text-caption text-ink-secondary">
                  {e.resourceId}
                </span>
              ) : null}
            </dd>
            <dt className="text-ink-tertiary">IP address</dt>
            <dd className="font-mono text-caption text-ink">
              {e.ipAddress ?? "—"}
            </dd>
            <dt className="text-ink-tertiary">Device</dt>
            <dd className="text-caption break-words text-ink">
              {e.userAgent ?? "—"}
            </dd>
            <dt className="text-ink-tertiary">Correlation id</dt>
            <dd className="font-mono text-caption break-all text-ink">
              {e.correlationId ?? "—"}
            </dd>
          </dl>
          {e.metadata !== null && e.metadata !== undefined ? (
            <div className="flex flex-col gap-2">
              <p className="text-body-sm font-medium text-ink">Details</p>
              <pre className="max-h-96 overflow-auto rounded-control bg-surface-muted p-3 font-mono text-caption whitespace-pre-wrap text-ink">
                {JSON.stringify(e.metadata, null, 2)}
              </pre>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ExportLink({
  from,
  to,
  filters,
}: {
  from?: string;
  to?: string;
  filters: {
    action?: string;
    resourceType?: string;
    outcome?: AuditEntry["outcome"];
  };
}) {
  // Without dates, export the last 30 days. The API allows up to 366 days.
  // "en-CA" formats a date as YYYY-MM-DD, in this device's zone.
  const today = new Date().toLocaleDateString("en-CA");
  const toDay = to ?? today;
  const fromDay = from ?? addDays(toDay, -29);
  const span =
    (Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) /
      86_400_000 +
    1;
  const ok = span > 0 && span <= MAX_EXPORT_DAYS;
  const href = auditExportHref({
    ...filters,
    from: dayStartIso(fromDay)!,
    to: dayEndIso(toDay)!,
  });
  return (
    <div className="flex flex-col gap-1">
      {ok ? (
        <Button asChild variant="secondary">
          <a href={href} download>
            <Download aria-hidden />
            Export CSV
          </a>
        </Button>
      ) : (
        <Button variant="secondary" disabled>
          <Download aria-hidden />
          Export CSV
        </Button>
      )}
      <span className="text-caption text-ink-tertiary">
        {ok
          ? from || to
            ? "Exports the dates chosen."
            : "Exports the last 30 days."
          : `Choose at most ${MAX_EXPORT_DAYS} days to export.`}
      </span>
    </div>
  );
}

/** Who did what, when: every recorded action, searchable and exportable. */
export function AuditLog() {
  const url = useSearchParamsState();
  const [open, setOpen] = useState<AuditEntry | null>(null);
  const filters = {
    action: url.get("action"),
    resourceType: url.get("resourceType"),
    outcome: url.get("outcome") as AuditEntry["outcome"] | undefined,
  };
  const q = useAuditLog({
    ...filters,
    actorId: url.get("actorId"),
    from: dayStartIso(url.get("from")),
    to: dayEndIso(url.get("to")),
    page: url.page,
  });

  const columns: Column<AuditEntry>[] = [
    {
      key: "when",
      header: "When",
      className: "whitespace-nowrap",
      cell: (e) => <DateTime value={e.timestamp} />,
    },
    {
      key: "action",
      header: "Action",
      cell: (e) => (
        <span className="font-medium text-ink">{humanize(e.action)}</span>
      ),
    },
    {
      key: "who",
      header: "Who",
      cell: (e) => <span className="line-clamp-1 break-all">{actor(e)}</span>,
    },
    {
      key: "resource",
      header: "Resource",
      hideOnMobile: true,
      cell: (e) => e.resourceType,
    },
    {
      key: "outcome",
      header: "Outcome",
      cell: (e) => <StatusBadge kind="outcome" status={e.outcome} />,
    },
    {
      key: "details",
      header: "Details",
      align: "right",
      cell: (e) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(ev) => {
            ev.stopPropagation();
            setOpen(e);
          }}
          aria-label={`Details of ${humanize(e.action)}`}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SearchFilter
          param="action"
          label="Action"
          placeholder="For example, LOGIN_FAILED"
        />
        <SearchFilter
          param="resourceType"
          label="Resource"
          placeholder="For example, Consultation"
        />
        <SelectFilter
          param="outcome"
          label="Outcome"
          options={[
            ["SUCCESS", "Success"],
            ["FAILURE", "Failure"],
          ]}
        />
        <DateFilter param="from" label="From" />
        <DateFilter param="to" label="To" />
        <ClearFilters
          params={[
            "action",
            "resourceType",
            "outcome",
            "from",
            "to",
            "actorId",
          ]}
        />
        <div className="ml-auto">
          <ExportLink
            from={url.get("from")}
            to={url.get("to")}
            filters={filters}
          />
        </div>
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={8} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No entries match"
          description="Try other dates or clear the filters."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={q.data.items}
            rowKey={(e) => e.id}
            caption="Audit log"
            onRowClick={setOpen}
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
      {open ? <EntrySheet entry={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
