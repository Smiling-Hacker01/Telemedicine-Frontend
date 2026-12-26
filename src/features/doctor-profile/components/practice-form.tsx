"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Notice } from "@/components/shared/states";
import { TagInput } from "@/components/shared/tag-input";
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
import { toast } from "@/components/ui/toaster";
import { applyApiErrors } from "@/lib/forms";
import {
  useCreateDoctorProfile,
  useSpecialtyNames,
  useUpdateDoctorProfile,
  type OwnDoctor,
} from "../api";
import { practiceSchema, type PracticeValues } from "../schemas";

const FIELDS = [
  "licenseNumber",
  "specialties",
  "experienceYears",
  "consultationFee",
  "bio",
] as const;

function initialValues(doctor: OwnDoctor | null): PracticeValues {
  return {
    licenseNumber: doctor?.licenseNumber ?? "",
    specialties: doctor?.specialties ?? [],
    experienceYears: doctor ? String(doctor.experienceYears) : "",
    consultationFee: doctor ? String(Number(doctor.consultationFee)) : "",
    bio: doctor?.bio ?? "",
  };
}

/** Creates the doctor's practice profile, or edits it. */
export function PracticeForm({ doctor }: { doctor: OwnDoctor | null }) {
  const router = useRouter();
  const create = useCreateDoctorProfile();
  const update = useUpdateDoctorProfile();
  const specialties = useSpecialtyNames();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PracticeValues>({
    resolver: zodResolver(practiceSchema),
    defaultValues: initialValues(doctor),
  });
  const { errors, isDirty } = form.formState;
  const licenceChanged =
    form.watch("licenseNumber").trim() !== (doctor?.licenseNumber ?? "").trim();
  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    const body = {
      licenseNumber: v.licenseNumber,
      specialties: v.specialties,
      experienceYears: Number(v.experienceYears),
      consultationFee: Number(v.consultationFee),
      ...(v.bio ? { bio: v.bio } : {}),
    };
    try {
      const saved = doctor
        ? await update.mutateAsync(body)
        : await create.mutateAsync(body);
      form.reset(initialValues(saved));
      toast.success(
        doctor
          ? "Profile saved."
          : "Profile created. Next, verify your registration.",
      );
      router.refresh();
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, FIELDS));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>
              {doctor ? "Practice details" : "Set up your practice"}
            </CardTitle>
            <CardDescription>
              Patients see these on your profile when they choose a doctor.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormError message={formError} />
          </div>
          <Field
            label="Medical licence number"
            error={errors.licenseNumber?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                autoComplete="off"
                {...form.register("licenseNumber")}
              />
            )}
          </Field>
          <Field
            label="Years of practice"
            error={errors.experienceYears?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                inputMode="numeric"
                {...form.register("experienceYears")}
              />
            )}
          </Field>
          <Field
            label="Consultation fee (₹)"
            hint="What a patient pays for one consultation."
            error={errors.consultationFee?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                inputMode="decimal"
                {...form.register("consultationFee")}
              />
            )}
          </Field>
          <div className="hidden sm:block" />
          <Field
            label="Specialties"
            hint="Pick from the list or type your own, then press Enter."
            error={
              errors.specialties?.message ?? errors.specialties?.[0]?.message
            }
            required
            className="sm:col-span-2"
          >
            {(c) => (
              <Controller
                control={form.control}
                name="specialties"
                render={({ field }) => (
                  <TagInput
                    id={c.id}
                    aria-describedby={c["aria-describedby"]}
                    value={field.value}
                    onChange={field.onChange}
                    max={20}
                    maxLength={100}
                    itemLabel="Specialties"
                    placeholder="For example, Ayurveda"
                    suggestions={specialties.data}
                  />
                )}
              />
            )}
          </Field>
          <Field
            label="About you"
            optional
            hint="Your approach, training and the conditions you treat."
            error={errors.bio?.message}
            className="sm:col-span-2"
          >
            {(c) => (
              <Textarea
                {...c}
                rows={5}
                maxLength={2000}
                {...form.register("bio")}
              />
            )}
          </Field>
          {doctor?.isVerified && licenceChanged ? (
            <Notice tone="warning" className="sm:col-span-2">
              Changing your licence number removes your verified badge. Patients
              can&apos;t book you until it is verified again.
            </Notice>
          ) : null}
        </CardContent>
        <CardFooter className="justify-end">
          <Button
            type="submit"
            loading={pending}
            disabled={doctor ? !isDirty : false}
          >
            {doctor ? "Save changes" : "Create profile"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
