"use client";

import { ClipboardList } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import {
  ClearFilters,
  DateFilter,
  FilterBar,
  SelectFilter,
} from "@/components/shared/list-filters";
import { Money } from "@/components/shared/money";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { SheetContent, Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toaster";
import { doctorName, fullName } from "@/lib/format";
import { dayEndIso, dayStartIso } from "@/lib/time-series";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import {
  useAdminBookings,
  useAdminCancelBooking,
  type AdminBooking,
} from "../api";

const STATUSES = [
  "PENDING_PAYMENT",
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
const TYPE = { VIDEO: "Video", AUDIO: "Voice", CHAT: "Chat" } as const;
const CANCELLABLE: ReadonlyArray<AdminBooking["status"]> = [
  "PENDING_PAYMENT",
  "SCHEDULED",
  "IN_PROGRESS",
];

function BookingSheet({
  booking: c,
  onClose,
}: {
  booking: AdminBooking;
  onClose: () => void;
}) {
  const cancel = useAdminCancelBooking(c.id);
  const [confirming, setConfirming] = useState(false);
  const paid = c.payment?.status === "SUCCESS";
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        title={c.bookingReference}
        description={`${fullName(c.patient, "Patient")} with ${doctorName(c.doctor)}`}
      >
        <div className="flex flex-col gap-5 pb-6">
          <StatusBadge kind="consultation" status={c.status} />
          <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-3 text-body-sm">
            <dt className="text-ink-tertiary">When</dt>
            <dd className="text-ink">
              <DateTime value={c.scheduledStartTime} showZone />
            </dd>
            <dt className="text-ink-tertiary">Type</dt>
            <dd className="text-ink">{TYPE[c.consultationType]}</dd>
            <dt className="text-ink-tertiary">Patient</dt>
            <dd className="text-ink">{fullName(c.patient, "—")}</dd>
            <dt className="text-ink-tertiary">Doctor</dt>
            <dd className="text-ink">{doctorName(c.doctor)}</dd>
            <dt className="text-ink-tertiary">Payment</dt>
            <dd className="flex flex-wrap items-center gap-2 text-ink">
              {c.payment ? (
                <>
                  <Money
                    amount={c.payment.amount}
                    currency={c.payment.currency}
                  />
                  <StatusBadge kind="payment" status={c.payment.status} />
                </>
              ) : (
                "None"
              )}
            </dd>
            <dt className="text-ink-tertiary">Moved</dt>
            <dd className="text-ink tabular">
              {c.rescheduleCount} {c.rescheduleCount === 1 ? "time" : "times"}
            </dd>
            <dt className="text-ink-tertiary">Pre-visit form</dt>
            <dd className="text-ink">{c.hasIntake ? "Sent" : "Not sent"}</dd>
            <dt className="text-ink-tertiary">Prescription</dt>
            <dd className="text-ink">
              {c.hasPrescription ? "Issued" : "None"}
            </dd>
            {c.actualStartTime ? (
              <>
                <dt className="text-ink-tertiary">Started</dt>
                <dd className="text-ink">
                  <DateTime value={c.actualStartTime} />
                </dd>
              </>
            ) : null}
            {c.actualEndTime ? (
              <>
                <dt className="text-ink-tertiary">Ended</dt>
                <dd className="text-ink">
                  <DateTime value={c.actualEndTime} />
                </dd>
              </>
            ) : null}
            {c.cancellationReason ? (
              <>
                <dt className="text-ink-tertiary">Cancelled</dt>
                <dd className="text-ink">
                  {c.cancellationReason}
                  {c.cancelledBy ? (
                    <span className="text-ink-tertiary">
                      {" "}
                      (by {c.cancelledBy.toLowerCase()})
                    </span>
                  ) : null}
                </dd>
              </>
            ) : null}
          </dl>
          {CANCELLABLE.includes(c.status) ? (
            <Button
              variant="danger-ghost"
              className="self-start"
              onClick={() => setConfirming(true)}
            >
              Cancel appointment
            </Button>
          ) : null}
        </div>
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title="Cancel this appointment?"
          description={
            paid
              ? "The patient and doctor are told, and the patient gets a full refund of what's left of their payment."
              : "The patient and doctor are told, and the time opens up again."
          }
          confirmLabel="Cancel appointment"
          tone="danger"
          reason={{
            label: "Reason (both of them read this)",
            minLength: 5,
            maxLength: 500,
          }}
          onConfirm={async (reason) => {
            await cancel.mutateAsync(reason.trim());
            toast.success("Appointment cancelled.");
            onClose();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function columnsFor(open: (c: AdminBooking) => void): Column<AdminBooking>[] {
  return [
    {
      key: "when",
      header: "When",
      cell: (c) => <DateTime value={c.scheduledStartTime} />,
    },
    {
      key: "patient",
      header: "Patient",
      cell: (c) => fullName(c.patient, "—"),
    },
    { key: "doctor", header: "Doctor", cell: (c) => doctorName(c.doctor) },
    {
      key: "type",
      header: "Type",
      hideOnMobile: true,
      cell: (c) => TYPE[c.consultationType],
    },
    {
      key: "reference",
      header: "Reference",
      hideOnMobile: true,
      cell: (c) => (
        <span className="font-mono text-caption">{c.bookingReference}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (c) => <StatusBadge kind="consultation" status={c.status} />,
    },
    {
      key: "details",
      header: "Details",
      align: "right",
      cell: (c) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            open(c);
          }}
          aria-label={`Details of ${c.bookingReference}`}
        >
          Details
        </Button>
      ),
    },
  ];
}

const FILTERS = ["status", "from", "to", "doctorId", "patientId"] as const;

/** Every consultation on the platform, filterable by status and date. */
export function BookingsList() {
  const url = useSearchParamsState();
  const [open, setOpen] = useState<AdminBooking | null>(null);
  const q = useAdminBookings({
    status: url.get("status") as AdminBooking["status"] | undefined,
    doctorId: url.get("doctorId"),
    patientId: url.get("patientId"),
    from: dayStartIso(url.get("from")),
    to: dayEndIso(url.get("to")),
    page: url.page,
  });
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SelectFilter
          param="status"
          label="Status"
          options={STATUSES.map(
            (s) => [s, statusLabel("consultation", s)] as const,
          )}
        />
        <DateFilter param="from" label="From" />
        <DateFilter param="to" label="To" />
        <ClearFilters params={FILTERS} />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No appointments match"
          description="Try other dates or clear the filters."
        />
      ) : (
        <>
          <DataTable
            columns={columnsFor(setOpen)}
            rows={q.data.items}
            rowKey={(c) => c.id}
            caption="Appointments"
            onRowClick={setOpen}
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
      {open ? (
        <BookingSheet booking={open} onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}
