"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { applyApiErrors, retryHint } from "@/lib/forms";
import { ROLE_HOME, safeReturnTo } from "@/lib/session/guard";
import { useSignIn } from "../api";
import { signInSchema, type SignInValues } from "../schemas";
import { loadPage } from "@/lib/navigation";

const REASONS: Record<string, { tone: "info" | "success"; text: string }> = {
  expired: { tone: "info", text: "Your session ended. Please sign in again." },
  "signed-out": { tone: "success", text: "You have signed out." },
  "password-reset": {
    tone: "success",
    text: "Your password was changed. Sign in with the new one.",
  },
  "two-step-expired": {
    tone: "info",
    text: "That took too long. Please enter your password again.",
  },
};

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo");
  const reason = REASONS[params.get("reason") ?? ""];
  const signIn = useSignIn();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await signIn.mutateAsync(values);
      if (result.mfaRequired) {
        const next = new URLSearchParams();
        if (returnTo) next.set("returnTo", returnTo);
        router.push(`/sign-in/two-step${next.size ? `?${next}` : ""}`);
        return;
      }
      // A full load so the new session cookies reach every server layout.
      loadPage(safeReturnTo(returnTo, ROLE_HOME[result.user.role]));
    } catch (error) {
      setFormError(
        retryHint(error) ??
          applyApiErrors(error, form.setError, ["email", "password"]),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {reason ? <Notice tone={reason.tone}>{reason.text}</Notice> : null}
      <FormError message={formError} />
      <Field label="Email" error={errors.email?.message} required>
        {(c) => (
          <Input
            {...c}
            type="email"
            autoComplete="email"
            inputMode="email"
            {...form.register("email")}
          />
        )}
      </Field>
      <Field label="Password" error={errors.password?.message} required>
        {(c) => (
          <PasswordInput
            {...c}
            autoComplete="current-password"
            {...form.register("password")}
          />
        )}
      </Field>
      <div className="-mt-1 flex justify-end">
        <Link
          href="/forgot-password"
          className="text-body-sm font-medium text-primary hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
      <Button type="submit" size="lg" block loading={signIn.isPending}>
        Sign in
      </Button>
      <p className="text-center text-body-sm text-ink-secondary">
        New to Divish?{" "}
        <Link
          href="/sign-up"
          className="font-medium text-primary hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
