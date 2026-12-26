"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmailVerificationNotice, useSignOut } from "@/features/auth";
import type { SessionUser } from "@/lib/session/types";

const ROLE = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  ADMIN: "Administrator",
} as const;

export function AccountOverview({ user }: { user: SessionUser }) {
  const signOut = useSignOut();
  const [confirm, setConfirm] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body-sm">
          <dt className="text-ink-tertiary">Email</dt>
          <dd className="flex flex-wrap items-center gap-2 text-ink">
            {user.email}
            {user.emailVerified ? (
              <Badge tone="success">Confirmed</Badge>
            ) : (
              <Badge tone="warning">Not confirmed</Badge>
            )}
          </dd>
          <dt className="text-ink-tertiary">Account type</dt>
          <dd className="text-ink">{ROLE[user.role]}</dd>
        </dl>
        {!user.emailVerified ? (
          <EmailVerificationNotice
            email={user.email}
            reason="Some actions, such as booking, need a confirmed email address."
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-body-sm text-ink-secondary">
            Lost a device, or signed in somewhere you shouldn&apos;t have?
          </p>
          <Button variant="secondary" onClick={() => setConfirm(true)}>
            <LogOut aria-hidden />
            Sign out everywhere
          </Button>
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Sign out on every device?"
        description="This includes this browser. You'll need your password (and two-step code) to sign in again."
        confirmLabel="Sign out everywhere"
        tone="danger"
        onConfirm={() => signOut.mutateAsync(true)}
      />
    </Card>
  );
}
