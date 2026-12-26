"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { toast } from "@/components/ui/toaster";
import {
  newPasswordField,
  PasswordRules,
  useChangePassword,
} from "@/features/auth";
import { isApiError } from "@/lib/api";
import { applyApiErrors, retryHint } from "@/lib/forms";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: newPasswordField,
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, {
    path: ["confirm"],
    message: "The passwords don't match.",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password you haven't used here.",
  });
type Values = z.infer<typeof schema>;

export function ChangePassword() {
  const change = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirm: "" },
  });
  const value = useWatch({ control: form.control, name: "newPassword" });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(
    async ({ currentPassword, newPassword }) => {
      setFormError(null);
      try {
        await change.mutateAsync({ currentPassword, newPassword });
        form.reset();
        toast.success("Password changed. Other devices have been signed out.");
      } catch (e) {
        if (isApiError(e) && e.errorCode === "INVALID_CURRENT_PASSWORD") {
          form.setError(
            "currentPassword",
            { message: "That isn't your current password." },
            { shouldFocus: true },
          );
          return;
        }
        setFormError(
          retryHint(e) ??
            applyApiErrors(e, form.setError, [
              "currentPassword",
              "newPassword",
            ]),
        );
      }
    },
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Password</CardTitle>
            <CardDescription>
              Changing it signs you out on your other devices.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex max-w-md flex-col gap-4">
          <FormError message={formError} />
          <Field
            label="Current password"
            error={errors.currentPassword?.message}
            required
          >
            {(c) => (
              <PasswordInput
                {...c}
                autoComplete="current-password"
                {...form.register("currentPassword")}
              />
            )}
          </Field>
          <Field
            label="New password"
            error={errors.newPassword?.message}
            required
          >
            {(c) => (
              <div className="flex flex-col gap-2">
                <PasswordInput
                  {...c}
                  autoComplete="new-password"
                  {...form.register("newPassword")}
                />
                <PasswordRules value={value} />
              </div>
            )}
          </Field>
          <Field
            label="Type the new password again"
            error={errors.confirm?.message}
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
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" loading={change.isPending}>
            Change password
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
