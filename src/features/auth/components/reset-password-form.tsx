"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { isApiError } from "@/lib/api";
import { applyApiErrors, retryHint } from "@/lib/forms";
import { useResetPassword } from "../api";
import { linkTokenPattern, resetSchema } from "../schemas";
import { PasswordRules } from "./password-rules";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const reset = useResetPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const [linkBroken, setLinkBroken] = useState(
    !token || !linkTokenPattern.test(token),
  );
  const form = useForm<{ password: string; confirm: string }>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const password = useWatch({ control: form.control, name: "password" });

  if (linkBroken || !token) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="warning" title="This link doesn't work any more">
          Reset links work once and expire after a short time. Ask for a new
          one.
        </Notice>
        <Button asChild size="lg" block>
          <Link href="/forgot-password">Send a new link</Link>
        </Button>
      </div>
    );
  }

  const onSubmit = form.handleSubmit(async ({ password: newPassword }) => {
    setFormError(null);
    try {
      await reset.mutateAsync({ token, newPassword });
      router.replace("/sign-in?reason=password-reset");
    } catch (error) {
      if (
        isApiError(error) &&
        error.status === 400 &&
        error.fieldErrors.every((f) => f.path !== "newPassword")
      ) {
        setLinkBroken(true);
        return;
      }
      setFormError(
        retryHint(error) ?? applyApiErrors(error, form.setError, ["password"]),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field
        label="New password"
        error={form.formState.errors.password?.message}
        required
      >
        {(c) => (
          <div className="flex flex-col gap-2">
            <PasswordInput
              {...c}
              autoComplete="new-password"
              {...form.register("password")}
            />
            <PasswordRules value={password} />
          </div>
        )}
      </Field>
      <Field
        label="Type it again"
        error={form.formState.errors.confirm?.message}
        required
      >
        {(c) => (
          <PasswordInput
            {...c}
            autoComplete="new-password"
            {...form.register("confirm")}
          />
        )}
      </Field>
      <p className="text-body-sm text-ink-secondary">
        For your safety, this signs you out on every device.
      </p>
      <Button type="submit" size="lg" block loading={reset.isPending}>
        Save new password
      </Button>
    </form>
  );
}
