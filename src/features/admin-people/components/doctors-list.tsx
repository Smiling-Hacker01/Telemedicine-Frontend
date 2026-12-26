"use client";

import { MoreHorizontal, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import {
  ClearFilters,
  FilterBar,
  SearchFilter,
  SelectFilter,
} from "@/components/shared/list-filters";
import { Pagination } from "@/components/shared/pagination";
import { Rating } from "@/components/shared/rating";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toaster";
import { doctorName, formatMoney } from "@/lib/format";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import {
  useAdminDoctors,
  useRevokeVerification,
  type AdminDoctor,
} from "../api";

function DoctorActions({ doctor }: { doctor: AdminDoctor }) {
  const revoke = useRevokeVerification(doctor.id);
  const [revoking, setRevoking] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${doctorName(doctor)}`}
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/admin/verifications?doctorId=${doctor.id}`}>
              Verification requests
            </Link>
          </DropdownMenuItem>
          {doctor.isVerified ? (
            <>
              <DropdownMenuItem asChild>
                <Link href={`/doctors/${doctor.id}`}>Public profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                tone="danger"
                onSelect={() => setRevoking(true)}
              >
                Revoke verification
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={revoking}
        onOpenChange={setRevoking}
        title="Revoke verification?"
        description={`${doctorName(doctor)} loses the verified badge and disappears from search. Patients can't book them until a new request is approved. Bookings already made stay.`}
        confirmLabel="Revoke verification"
        tone="danger"
        reason={{
          label: "Reason (the doctor reads this)",
          hint: "Say what they need to fix. At least 10 characters.",
          minLength: 10,
          maxLength: 1000,
        }}
        onConfirm={async (reason) => {
          await revoke.mutateAsync(reason);
          toast.success("Verification revoked.");
        }}
      />
    </>
  );
}

const columns: Column<AdminDoctor>[] = [
  {
    key: "doctor",
    header: "Doctor",
    cell: (d) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-ink">{doctorName(d)}</span>
        <span className="truncate text-caption text-ink-secondary">
          {d.email}
        </span>
      </div>
    ),
  },
  {
    key: "licence",
    header: "Licence",
    hideOnMobile: true,
    cell: (d) => (
      <span className="font-mono text-caption">{d.licenseNumber}</span>
    ),
  },
  {
    key: "specialties",
    header: "Specialties",
    hideOnMobile: true,
    cell: (d) => (
      <span className="line-clamp-2 text-body-sm">
        {d.specialties.join(", ")}
      </span>
    ),
  },
  {
    key: "fee",
    header: "Fee",
    align: "right",
    cell: (d) => (
      <span className="tabular">{formatMoney(d.consultationFee)}</span>
    ),
  },
  {
    key: "rating",
    header: "Rating",
    hideOnMobile: true,
    cell: (d) => <Rating rating={d.rating} count={d.totalReviews} />,
  },
  {
    key: "verified",
    header: "Verification",
    cell: (d) => <VerifiedBadge verified={d.isVerified} />,
  },
  {
    key: "actions",
    header: "Actions",
    align: "right",
    cell: (d) => <DoctorActions doctor={d} />,
  },
];

/** The doctor directory, with verification state. */
export function DoctorsList() {
  const url = useSearchParamsState();
  const q = useAdminDoctors({
    q: url.get("q"),
    verified: url.get("verified") as "true" | "false" | undefined,
    page: url.page,
  });
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SearchFilter label="Search" placeholder="Name, email or licence" />
        <SelectFilter
          param="verified"
          label="Verification"
          options={[
            ["true", "Verified"],
            ["false", "Not verified"],
          ]}
        />
        <ClearFilters params={["q", "verified"]} />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors match"
          description="Try a different search or clear the filters."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={q.data.items}
            rowKey={(d) => d.id}
            caption="Doctors"
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
    </div>
  );
}
