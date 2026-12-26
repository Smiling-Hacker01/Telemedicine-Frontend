"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioItem } from "@/components/ui/controls";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { applyApiErrors, retryHint } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { useSignUp } from "../api";
import { signUpSchema, type SignUpValues } from "../schemas";
import { PasswordRules } from "./password-rules";
import { loadPage } from "@/lib/navigation";

const ROLES = [
  {
    value: "PATIENT",
    title: "I need care",
    text: "Book consultations with verified doctors.",
  },
  {
    value: "DOCTOR",
    title: "I'm a doctor",
    text: "Offer consultations after a credential check.",
  },
] as const;

export function SignUpForm({
  initialRole = "PATIENT",
}: {
  initialRole?: "PATIENT" | "DOCTOR";
}) {
  const signUp = useSignUp();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      role: initialRole,
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
    },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });

  const onSubmit = form.handleSubmit(async ({ phone, ...values }) => {
    setFormError(null);
    try {
      const { user } = await signUp.mutateAsync({
        ...values,
        ...(phone ? { phone } : {}),
      });
      loadPage(
        user.role === "DOCTOR"
          ? "/doctor/profile?welcome=1"
          : "/patient?welcome=1",
      );
    } catch (error) {
      setFormError(
        retryHint(error) ??
          applyApiErrors(error, form.setError, [
            "email",
            "password",
            "firstName",
            "lastName",
            "phone",
            "role",
          ]),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-body-sm font-medium text-ink">
          Who is this account for?
        </legend>
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={field.onChange}
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors",
                    field.value === r.value
                      ? "border-primary bg-primary-tint"
                      : "border-border bg-surface hover:bg-surface-muted",
                  )}
                >
                  <RadioItem
                    value={r.value}
                    className="mt-0.5"
                    aria-label={r.title}
                  />
                  <span className="flex flex-col">
                    <span className="text-body-sm font-semibold text-ink">
                      {r.title}
                    </span>
                    <span className="text-caption font-normal text-ink-secondary">
                      {r.text}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message} required>
          {(c) => (
            <Input
              {...c}
              autoComplete="given-name"
              {...form.register("firstName")}
            />
          )}
        </Field>
        <Field label="Last name" error={errors.lastName?.message} required>
          {(c) => (
            <Input
              {...c}
              autoComplete="family-name"
              {...form.register("lastName")}
            />
          )}
        </Field>
      </div>
      <Field
        label="Email"
        hint="We'll send a link to confirm it."
        error={errors.email?.message}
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
      <Field
        label="Mobile number"
        optional
        hint="With country code, for example +919876543210."
        error={errors.phone?.message}
      >
        {(c) => (
          <Input
            {...c}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            {...form.register("phone")}
          />
        )}
      </Field>
      <Field label="Password" error={errors.password?.message} required>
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
      <Button type="submit" size="lg" block loading={signUp.isPending}>
        Create account
      </Button>
      <p className="text-center text-body-sm text-ink-secondary">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
