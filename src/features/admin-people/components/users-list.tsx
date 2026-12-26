"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MoreHorizontal, Users } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import {
  ClearFilters,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { doctorName, fullName, humanize } from "@/lib/format";
import { applyApiErrors } from "@/lib/forms";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { useSessionUser } from "@/lib/session/context";
import {
  useAdminUsers,
  useResetMfa,
  useUserAction,
  type AdminUser,
  type UserAction,
  type UserFilters,
} from "../api";

const ROLES = [
  ["PATIENT", "Patients"],
  ["DOCTOR", "Doctors"],
  ["ADMIN", "Admins"],
] as const;
const YES_NO = (yes: string, no: string) =>
  [
    ["true", yes],
    ["false", no],
  ] as const;

const REASON = {
  label: "Reason",
  hint: "Kept in the audit log. At least 10 characters.",
  minLength: 10,
  maxLength: 500,
};

const ACTION_COPY: Record<
  UserAction,
  { title: string; description: string; confirm: string; done: string }
> = {
  deactivate: {
    title: "Deactivate this account?",
    description:
      "They are signed out everywhere and can't sign in until the account is activated again.",
    confirm: "Deactivate",
    done: "Account deactivated.",
  },
  activate: {
    title: "Activate this account?",
    description: "They can sign in again.",
    confirm: "Activate",
    done: "Account activated.",
  },
  unlock: {
    title: "Unlock this account?",
    description:
      "The account was locked after repeated failed sign-ins. Unlocking lets them try again now.",
    confirm: "Unlock",
    done: "Account unlocked.",
  },
};

const resetSchema = z.object({
  reason: z.string().trim().min(10, "At least 10 characters.").max(500),
  totpToken: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your own app."),
});

function ResetMfaDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AdminUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reset = useResetMfa(user.id);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { reason: "", totpToken: "" },
  });
  const { errors } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await reset.mutateAsync(v);
      toast.success("Two-step sign-in was reset.");
      onOpenChange(false);
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, ["reason", "totpToken"]));
    }
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader
          title="Reset two-step sign-in?"
          description={`${user.email} signs in with their password only until they set it up again. Confirm with a code from your own authenticator app.`}
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field
            label="Reason"
            hint={REASON.hint}
            error={errors.reason?.message}
          >
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={500}
                {...form.register("reason")}
              />
            )}
          </Field>
          <Field label="Your 6-digit code" error={errors.totpToken?.message}>
            {(c) => (
              <Input
                {...c}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="w-40 font-mono tracking-widest"
                {...form.register("totpToken")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="submit" variant="danger" loading={reset.isPending}>
              Reset two-step sign-in
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UserActions({ user }: { user: AdminUser }) {
  const me = useSessionUser();
  const act = useUserAction(user.id);
  const [action, setAction] = useState<UserAction | null>(null);
  const [resetting, setResetting] = useState(false);
  const self = me.id === user.id;
  const copy = action ? ACTION_COPY[action] : null;
  if (self) return <span className="text-caption text-ink-tertiary">You</span>;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${user.email}`}
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {user.locked ? (
            <DropdownMenuItem onSelect={() => setAction("unlock")}>
              Unlock
            </DropdownMenuItem>
          ) : null}
          {user.mfaEnabled ? (
            <DropdownMenuItem onSelect={() => setResetting(true)}>
              Reset two-step sign-in
            </DropdownMenuItem>
          ) : null}
          {user.isActive ? (
            <DropdownMenuItem
              tone="danger"
              onSelect={() => setAction("deactivate")}
            >
              Deactivate
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setAction("activate")}>
              Activate
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {copy && action ? (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setAction(null)}
          title={copy.title}
          description={
            <>
              <span className="font-medium text-ink">{user.email}</span>.{" "}
              {copy.description}
            </>
          }
          confirmLabel={copy.confirm}
          tone={action === "deactivate" ? "danger" : "primary"}
          reason={REASON}
          onConfirm={async (reason) => {
            await act.mutateAsync({ action, reason });
            toast.success(copy.done);
          }}
        />
      ) : null}
      {resetting ? (
        <ResetMfaDialog user={user} open onOpenChange={setResetting} />
      ) : null}
    </>
  );
}

const columns: Column<AdminUser>[] = [
  {
    key: "person",
    header: "Person",
    cell: (u) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-ink">
          {u.role === "DOCTOR" ? doctorName(u) : fullName(u, "No name")}
        </span>
        <span className="truncate text-caption text-ink-secondary">
          {u.email}
        </span>
      </div>
    ),
  },
  { key: "role", header: "Role", cell: (u) => humanize(u.role) },
  {
    key: "state",
    header: "Status",
    cell: (u) => (
      <div className="flex flex-wrap gap-1">
        {u.isActive ? (
          <Badge tone="success">Active</Badge>
        ) : (
          <Badge tone="neutral">Deactivated</Badge>
        )}
        {u.locked ? <Badge tone="danger">Locked</Badge> : null}
        {!u.emailVerified ? (
          <Badge tone="warning">Email not confirmed</Badge>
        ) : null}
        {u.role === "DOCTOR" && u.doctorVerified === false ? (
          <Badge tone="warning">Not verified</Badge>
        ) : null}
        {u.mfaEnabled ? <Badge tone="info">Two-step on</Badge> : null}
      </div>
    ),
  },
  {
    key: "joined",
    header: "Joined",
    hideOnMobile: true,
    cell: (u) => <DateTime value={u.createdAt} style="date" />,
  },
  {
    key: "actions",
    header: "Actions",
    align: "right",
    cell: (u) => <UserActions user={u} />,
  },
];

const FILTERS = ["q", "role", "active", "locked", "emailVerified"] as const;

/** Every account, searchable, with the actions an admin may take on each. */
export function UsersList() {
  const url = useSearchParamsState();
  const pick = <T extends string>(k: string) => url.get(k) as T | undefined;
  const filters: UserFilters = {
    q: pick("q"),
    role: pick("role"),
    active: pick("active"),
    locked: pick("locked"),
    emailVerified: pick("emailVerified"),
    page: url.page,
  };
  const q = useAdminUsers(filters);
  return (
    <div className="flex flex-col gap-4">
      <FilterBar>
        <SearchFilter label="Search" placeholder="Name or email" />
        <SelectFilter param="role" label="Role" options={ROLES} />
        <SelectFilter
          param="active"
          label="Account"
          options={YES_NO("Active", "Deactivated")}
        />
        <SelectFilter
          param="locked"
          label="Sign-in"
          options={YES_NO("Locked", "Not locked")}
        />
        <SelectFilter
          param="emailVerified"
          label="Email"
          options={YES_NO("Confirmed", "Not confirmed")}
        />
        <ClearFilters params={FILTERS} />
      </FilterBar>
      {q.isPending ? (
        <ListSkeleton rows={6} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No accounts match"
          description="Try a different search or clear the filters."
        />
      ) : (
        <>
          <p className="text-caption text-ink-tertiary" aria-live="polite">
            {q.data.meta.total.toLocaleString("en-IN")}{" "}
            {q.data.meta.total === 1 ? "account" : "accounts"}
          </p>
          <DataTable
            columns={columns}
            rows={q.data.items}
            rowKey={(u) => u.id}
            caption="Accounts"
          />
          <Pagination meta={q.data.meta} onPage={(page) => url.set({ page })} />
        </>
      )}
    </div>
  );
}
