"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { FormError } from "@/components/shared/form-error";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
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
import { Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";
import { applyApiErrors } from "@/lib/forms";
import { usePatientProfile, useUpdatePatientProfile } from "../api";

const phone = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .regex(
      /^\+[1-9]\d{6,14}$/,
      "Use the international format, for example +919876543210.",
    ),
]);
const schema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(100),
  lastName: z.string().trim().min(1, "Enter your last name.").max(100),
  phone,
  dateOfBirth: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .refine(
      (v) => !v || new Date(v) < new Date(),
      "The date must be in the past.",
    ),
  gender: z.string(),
  bloodGroup: z.string(),
  address: z.string().trim().max(500),
  emergencyContactName: z.string().trim().max(100),
  emergencyContactPhone: phone,
});
type Values = z.infer<typeof schema>;

const GENDERS = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
  ["OTHER", "Other"],
  ["PREFER_NOT_TO_SAY", "Prefer not to say"],
] as const;
const BLOOD = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
] as const;
const bloodLabel = (b: string) =>
  b.replace("_POSITIVE", "+").replace("_NEGATIVE", "−");
const NONE = "none";
const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function PatientProfileForm() {
  const router = useRouter();
  const profile = usePatientProfile();
  if (profile.isPending) return <ListSkeleton rows={4} />;
  if (profile.isError)
    return (
      <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
    );
  const p = profile.data;
  return (
    <Form
      onSaved={() => router.refresh()}
      initial={{
        firstName: p.firstName,
        lastName: p.lastName,
        phone: p.phone ?? "",
        dateOfBirth: p.dateOfBirth?.slice(0, 10) ?? "",
        gender: p.gender ?? NONE,
        bloodGroup: p.bloodGroup ?? NONE,
        address: p.address ?? "",
        emergencyContactName: p.emergencyContactName ?? "",
        emergencyContactPhone: p.emergencyContactPhone ?? "",
      }}
    />
  );
}

function Form({ initial, onSaved }: { initial: Values; onSaved: () => void }) {
  const update = useUpdatePatientProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      const saved = await update.mutateAsync({
        firstName: v.firstName,
        lastName: v.lastName,
        phone: orNull(v.phone),
        dateOfBirth: orNull(v.dateOfBirth),
        gender:
          v.gender === NONE ? null : (v.gender as (typeof GENDERS)[number][0]),
        bloodGroup:
          v.bloodGroup === NONE
            ? null
            : (v.bloodGroup as (typeof BLOOD)[number]),
        address: orNull(v.address),
        emergencyContactName: orNull(v.emergencyContactName),
        emergencyContactPhone: orNull(v.emergencyContactPhone),
      });
      form.reset({
        ...v,
        firstName: saved.firstName,
        lastName: saved.lastName,
      });
      toast.success("Profile saved.");
      onSaved();
    } catch (e) {
      setFormError(
        applyApiErrors(
          e,
          form.setError,
          Object.keys(initial) as (keyof Values)[],
        ),
      );
    }
  });

  const select = (
    name: "gender" | "bloodGroup",
    label: string,
    options: ReadonlyArray<readonly [string, string]>,
  ) => (
    <Field label={label} optional>
      {(c) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id={c.id} className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Not given</SelectItem>
                {options.map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      )}
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Personal details</CardTitle>
            <CardDescription>
              Your doctor sees your name, age and blood group to treat you
              safely.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormError message={formError} />
          </div>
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
          <Field label="Mobile number" optional error={errors.phone?.message}>
            {(c) => (
              <Input
                {...c}
                type="tel"
                autoComplete="tel"
                {...form.register("phone")}
              />
            )}
          </Field>
          <Field
            label="Date of birth"
            optional
            error={errors.dateOfBirth?.message}
          >
            {(c) => (
              <Input
                {...c}
                type="date"
                autoComplete="bday"
                {...form.register("dateOfBirth")}
              />
            )}
          </Field>
          {select("gender", "Gender", GENDERS)}
          {select(
            "bloodGroup",
            "Blood group",
            BLOOD.map((b) => [b, bloodLabel(b)] as const),
          )}
          <Field
            label="Address"
            optional
            className="sm:col-span-2"
            error={errors.address?.message}
          >
            {(c) => (
              <Textarea
                {...c}
                rows={2}
                autoComplete="street-address"
                {...form.register("address")}
              />
            )}
          </Field>
          <Field
            label="Emergency contact name"
            optional
            error={errors.emergencyContactName?.message}
          >
            {(c) => <Input {...c} {...form.register("emergencyContactName")} />}
          </Field>
          <Field
            label="Emergency contact number"
            optional
            error={errors.emergencyContactPhone?.message}
          >
            {(c) => (
              <Input
                {...c}
                type="tel"
                {...form.register("emergencyContactPhone")}
              />
            )}
          </Field>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" loading={update.isPending} disabled={!isDirty}>
            Save changes
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
