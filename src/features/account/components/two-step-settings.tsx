"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormError } from "@/components/shared/form-error";
import { Notice } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { toast } from "@/components/ui/toaster";
import { MfaEnrolment, useDisableMfa } from "@/features/auth";
import { applyApiErrors } from "@/lib/forms";
import type { SessionUser } from "@/lib/session/types";
import { reloadPage } from "@/lib/navigation";

const disableSchema = z.object({
  password: z.string().min(1, "Enter your password."),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

function DisableDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const router = useRouter();
  const disable = useDisableMfa();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof disableSchema>>({
    resolver: zodResolver(disableSchema),
    defaultValues: { password: "", code: "" },
  });
  const onSubmit = form.handleSubmit(async ({ password, code }) => {
    setFormError(null);
    try {
      await disable.mutateAsync({ password, totpToken: code });
      toast.success("Two-step sign-in is off.");
      onOpenChange(false);
      router.refresh();
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, ["password"]));
    }
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader
          title="Turn off two-step sign-in?"
          description="Your account will be protected by your password only."
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field
            label="Password"
            error={form.formState.errors.password?.message}
            required
          >
            {(c) => (
              <PasswordInput
                {...c}
                autoComplete="current-password"
                {...form.register("password")}
              />
            )}
          </Field>
          <Field
            label="Code from your authenticator app"
            error={form.formState.errors.code?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="font-mono"
                {...form.register("code")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Keep it on
            </Button>
            <Button type="submit" variant="danger" loading={disable.isPending}>
              Turn off
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Two-step sign-in: on, off, or set up on a new phone. Admins must keep it on. */
export function TwoStepSettings({
  user,
  lowRecoveryCodes,
}: {
  user: SessionUser;
  lowRecoveryCodes?: number | null;
}) {
  const [mode, setMode] = useState<"view" | "enrol">("view");
  const [disableOpen, setDisableOpen] = useState(false);
  const isAdmin = user.role === "ADMIN";
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle className="flex items-center gap-2">
            Two-step sign-in
            {user.mfaEnabled ? (
              <Badge tone="success">
                <ShieldCheck aria-hidden />
                On
              </Badge>
            ) : (
              <Badge tone="neutral">
                <ShieldOff aria-hidden />
                Off
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            A code from an authenticator app is asked for after your password.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {lowRecoveryCodes !== null && lowRecoveryCodes !== undefined ? (
          <Notice
            tone="warning"
            title={`${lowRecoveryCodes} recovery ${lowRecoveryCodes === 1 ? "code" : "codes"} left`}
          >
            Set up two-step sign-in again to get a new set.
          </Notice>
        ) : null}
        {mode === "enrol" ? (
          <MfaEnrolment
            alreadyEnabled={user.mfaEnabled}
            onDone={() => {
              // New tokens were stored; reload so every page sees the updated account.
              reloadPage();
            }}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={user.mfaEnabled ? "secondary" : "primary"}
              onClick={() => setMode("enrol")}
            >
              {user.mfaEnabled
                ? "Set up on a new phone"
                : "Turn on two-step sign-in"}
            </Button>
            {user.mfaEnabled && !isAdmin ? (
              <Button
                variant="danger-ghost"
                onClick={() => setDisableOpen(true)}
              >
                Turn off
              </Button>
            ) : null}
          </div>
        )}
        {isAdmin ? (
          <p className="text-caption font-normal text-ink-secondary">
            Administrators must keep two-step sign-in on.
          </p>
        ) : null}
      </CardContent>
      <DisableDialog open={disableOpen} onOpenChange={setDisableOpen} />
    </Card>
  );
}
