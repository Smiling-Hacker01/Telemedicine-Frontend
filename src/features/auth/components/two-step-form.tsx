"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/api";
import { retryHint } from "@/lib/forms";
import { ROLE_HOME, safeReturnTo } from "@/lib/session/guard";
import { useTwoStep } from "../api";
import { recoverySchema, totpSchema } from "../schemas";
import { loadPage } from "@/lib/navigation";

type Mode = "app" | "recovery";

/** The second sign-in step: a code from the authenticator app, or a recovery code. */
export function TwoStepForm() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo");
  const [mode, setMode] = useState<Mode>("app");
  const [formError, setFormError] = useState<string | null>(null);
  const twoStep = useTwoStep();
  const form = useForm<{ code: string }>({
    resolver: zodResolver(mode === "app" ? totpSchema : recoverySchema),
    defaultValues: { code: "" },
  });

  const onSubmit = form.handleSubmit(async ({ code }) => {
    setFormError(null);
    try {
      const result = await twoStep.mutateAsync(
        mode === "app" ? { totpToken: code } : { recoveryCode: code },
      );
      const home = ROLE_HOME[result.user.role];
      const next = safeReturnTo(returnTo, home);
      if (
        result.remainingRecoveryCodes !== null &&
        result.remainingRecoveryCodes <= 3
      ) {
        loadPage(
          `${result.user.role === "ADMIN" ? "/admin/security" : "/settings"}?recovery=${result.remainingRecoveryCodes}`,
        );
        return;
      }
      loadPage(next);
    } catch (error) {
      if (
        isApiError(error) &&
        (error.errorCode === "MFA_TICKET_EXPIRED" ||
          (error.status === 401 && /ticket/i.test(error.detail)))
      ) {
        router.replace(
          `/sign-in?reason=two-step-expired${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ""}`,
        );
        return;
      }
      form.setValue("code", "");
      setFormError(
        retryHint(error) ??
          (isApiError(error)
            ? error.detail
            : "That code didn't work. Please try again."),
      );
      form.setFocus("code");
    }
  });

  function switchMode(next: Mode) {
    setMode(next);
    setFormError(null);
    form.reset({ code: "" });
  }

  const error = form.formState.errors.code?.message;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      {mode === "app" ? (
        <Field
          label="Code from your authenticator app"
          hint="Open the app and enter the 6-digit code shown for Divish."
          error={error}
          required
        >
          {(c) => (
            <Input
              {...c}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              className="font-mono tracking-[0.3em]"
              {...form.register("code")}
            />
          )}
        </Field>
      ) : (
        <Field
          label="Recovery code"
          hint="Each recovery code works once."
          error={error}
          required
        >
          {(c) => (
            <Input
              {...c}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              className="font-mono"
              {...form.register("code")}
            />
          )}
        </Field>
      )}
      <Button type="submit" size="lg" block loading={twoStep.isPending}>
        Verify and sign in
      </Button>
      <Button
        type="button"
        variant="link"
        className="self-center"
        onClick={() => switchMode(mode === "app" ? "recovery" : "app")}
      >
        {mode === "app"
          ? "Use a recovery code instead"
          : "Use the authenticator app instead"}
      </Button>
    </form>
  );
}
