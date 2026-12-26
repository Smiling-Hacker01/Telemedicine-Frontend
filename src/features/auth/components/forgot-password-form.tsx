"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyApiErrors, retryHint } from "@/lib/forms";
import { useForgotPassword } from "../api";
import { forgotSchema } from "../schemas";

export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await forgot.mutateAsync(email);
      setSentTo(email);
    } catch (error) {
      setFormError(
        retryHint(error) ?? applyApiErrors(error, form.setError, ["email"]),
      );
    }
  });

  if (sentTo) {
    return (
      <div className="flex flex-col items-start gap-4" role="status">
        <span className="flex size-11 items-center justify-center rounded-full bg-success-tint text-success">
          <MailCheck className="size-5" aria-hidden />
        </span>
        <p className="text-body text-ink">
          If an account uses <strong className="font-semibold">{sentTo}</strong>
          , a link to choose a new password is on its way. It works for a
          limited time.
        </p>
        <p className="text-body-sm text-ink-secondary">
          Nothing arrived after a few minutes? Check the spam folder, or try
          again.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setSentTo(null)}>
            Try again
          </Button>
          <Button asChild variant="ghost">
            <Link href="/sign-in">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field
        label="Email"
        error={form.formState.errors.email?.message}
        required
      >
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
      <Button type="submit" size="lg" block loading={forgot.isPending}>
        Send reset link
      </Button>
      <Link
        href="/sign-in"
        className="self-center text-body-sm font-medium text-primary hover:underline"
      >
        Back to sign in
      </Link>
    </form>
  );
}
