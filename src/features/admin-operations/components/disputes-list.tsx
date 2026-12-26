"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Gavel } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { FilterBar, SelectFilter } from "@/components/shared/list-filters";
import { Money } from "@/components/shared/money";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { StatusBadge, statusLabel } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";
import { applyApiErrors } from "@/lib/forms";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useDisputes, useUpdateDispute, type Dispute } from "../api";

const STATUSES = ["OPEN", "UNDER_REVIEW", "WON", "LOST", "CLOSED"] as const;

/** Mirrors DISPUTE_TRANSITIONS on the backend: a decided dispute is final. */
const NEXT: Record<Dispute["status"], readonly Dispute["status"][]> = {
  OPEN: ["UNDER_REVIEW", "WON", "LOST", "CLOSED"],
  UNDER_REVIEW: ["OPEN", "WON", "LOST", "CLOSED"],
  WON: [],
  LOST: [],
  CLOSED: [],
};

const schema = z.object({
  status: z.enum(STATUSES),
  note: z.string().trim().max(1000),
});

function UpdateDialog({
  dispute,
  onClose,
}: {
  dispute: Dispute;
  onClose: () => void;
}) {
  const update = useUpdateDispute(dispute.id);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { status: dispute.status, note: "" },
  });
  const { errors } = form.formState;
  const status = form.watch("status");
  const note = form.watch("note");
  const unchanged = status === dispute.status && !note.trim();
  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        ...(v.status !== dispute.status ? { status: v.status } : {}),
        ...(v.note ? { note: v.note } : {}),
      });
      toast.success("Dispute updated.");
      onClose();
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, ["status", "note"]));
    }
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader
          title="Update dispute"
          description={
            status === "LOST"
              ? "A lost dispute counts against revenue, and the doctor's earning for it is reversed."
              : "Record what happened with the bank or payment provider."
          }
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field label="Status" error={errors.status?.message}>
            {(c) => (
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={c.id} className="h-10 w-56">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[dispute.status, ...NEXT[dispute.status]].map((s) => (
                        <SelectItem key={s} value={s}>
                          {statusLabel("dispute", s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label="Note" optional error={errors.note?.message}>
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={1000}
                {...form.register("note")}
              />
            )}
          </Field>
          {dispute.note ? (
            <p className="text-body-sm text-ink-secondary">
              Current note: {dispute.note}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="submit"
              loading={update.isPending}
              disabled={unchanged}
            >
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Chargebacks raised against payments, and their outcome. */
export function DisputesList() {
  const url = useSearchParamsState();
  const [editing, setEditing] = useState<Dispute | null>(null);
  const q = useDisputes({
    status: url.get("status") as Dispute["status"] | undefined,
    page: url.page,
  });
  const columns: Column<Dispute>[] = [
    {
      key: "opened",
      header: "Opened",
      cell: (d) => <DateTime value={d.createdAt} style="date" />,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (d) => <Money amount={d.amount} className="font-medium" />,
    },
    {
      key: "reason",
      header: "Reason",
      cell: (d) => (
        <div className="flex flex-col">
          <span className="line-clamp-2">{d.reason}</span>
          {d.note ? (
            <span className="line-clamp-1 text-caption text-ink-tertiary">
              {d.note}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "respond",
      header: "Respond by",
      hideOnMobile: true,
      cell: (d) => (d.respondBy ? <DateTime value={d.respondBy} /> : "—"),
    },
    {
      key: "status",
      header: "Status",
      cell: (d) => <StatusBadge kind="dispute" status={d.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      cell: (d) =>
        NEXT[d.status].length ? (
          <Button variant="secondary" size="sm" onClick={() => setEditing(d)}>
            Update
          </Button>
        ) : (
          <span className="text-caption text-ink-tertiary">
            {d.resolvedAt ? "Decided" : "Final"}
          </span>
        ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SelectFilter
          param="status"
          label="Status"
          options={STATUSES.map((s) => [s, statusLabel("dispute", s)] as const)}
        />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={5} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={Gavel}
          title="No disputes"
          description="Record one from a payment when a bank or the payment provider raises a chargeback."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={q.data.items}
            rowKey={(d) => d.id}
            caption="Disputes"
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
      {editing ? (
        <UpdateDialog dispute={editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}
