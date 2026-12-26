"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { isApiError } from "@/lib/api";
import { applyApiErrors } from "@/lib/forms";
import {
  useAmendPrescription,
  useCreatePrescription,
  type Prescription,
} from "../api";
import {
  emptyMedication,
  prescriptionSchema,
  type PrescriptionOutput,
  type PrescriptionValues,
} from "../schemas";
import { MedicineInput } from "./medicine-input";

interface Props {
  consultationId: string;
  /** When given, the form writes an amendment of this prescription. */
  current?: Prescription | null;
  doneHref: string;
}

export function PrescriptionForm({ consultationId, current, doneHref }: Props) {
  const router = useRouter();
  const create = useCreatePrescription(consultationId);
  const amend = useAmendPrescription(consultationId);
  const [formError, setFormError] = useState<string | null>(null);
  const amending = !!current;
  const form = useForm<PrescriptionValues, unknown, PrescriptionOutput>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: current
      ? {
          diagnosis: current.diagnosis,
          medications: current.medications.map((m) => ({
            ...m,
            instructions: m.instructions ?? "",
          })),
          advice: current.advice ?? "",
          reason: "",
        }
      : {
          diagnosis: "",
          medications: [emptyMedication],
          advice: "",
          reason: "",
        },
  });
  const meds = useFieldArray({ control: form.control, name: "medications" });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    if (amending && v.reason.length < 5) {
      form.setError(
        "reason",
        { message: "Explain the change in at least 5 characters." },
        { shouldFocus: true },
      );
      return;
    }
    const medications = v.medications.map(({ instructions, ...m }) => ({
      ...m,
      ...(instructions ? { instructions } : {}),
    }));
    const body = {
      diagnosis: v.diagnosis,
      medications,
      ...(v.advice ? { advice: v.advice } : {}),
    };
    try {
      if (current)
        await amend.mutateAsync({ id: current.id, ...body, reason: v.reason });
      else await create.mutateAsync(body);
      toast.success(
        amending
          ? "Prescription amended and sent to the patient."
          : "Prescription sent to the patient.",
      );
      router.push(doneHref);
    } catch (e) {
      if (
        isApiError(e) &&
        [
          "AMENDMENT_WINDOW_CLOSED",
          "PRESCRIPTION_SUPERSEDED",
          "CONFLICT",
        ].includes(e.errorCode)
      )
        return setFormError(e.detail);
      setFormError(
        applyApiErrors(e, form.setError, [
          "diagnosis",
          "medications",
          "advice",
          "reason",
        ]),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={formError} />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <Field label="Diagnosis" error={errors.diagnosis?.message} required>
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={2000}
                {...form.register("diagnosis")}
              />
            )}
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Medicines</CardTitle>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => meds.append(emptyMedication)}
            disabled={meds.fields.length >= 30}
          >
            <Plus aria-hidden />
            Add medicine
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {errors.medications?.root?.message || errors.medications?.message ? (
            <p className="text-caption text-danger" role="alert">
              {errors.medications.root?.message ?? errors.medications.message}
            </p>
          ) : null}
          {meds.fields.map((f, i) => {
            const e = errors.medications?.[i];
            return (
              <fieldset
                key={f.id}
                className="grid grid-cols-1 gap-3 rounded-card border border-border p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr_0.8fr]"
              >
                <legend className="sr-only">Medicine {i + 1}</legend>
                <Field label="Medicine" error={e?.name?.message} required>
                  {(c) => (
                    <Controller
                      control={form.control}
                      name={`medications.${i}.name`}
                      render={({ field }) => (
                        <MedicineInput
                          {...c}
                          value={field.value}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  )}
                </Field>
                <Field
                  label="Dose"
                  hint="e.g. 500 mg"
                  error={e?.dosage?.message}
                  required
                >
                  {(c) => (
                    <Input
                      {...c}
                      {...form.register(`medications.${i}.dosage`)}
                    />
                  )}
                </Field>
                <Field
                  label="How often"
                  hint="e.g. twice a day after food"
                  error={e?.frequency?.message}
                  required
                >
                  {(c) => (
                    <Input
                      {...c}
                      {...form.register(`medications.${i}.frequency`)}
                    />
                  )}
                </Field>
                <Field label="Days" error={e?.durationDays?.message} required>
                  {(c) => (
                    <Input
                      {...c}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={365}
                      {...form.register(`medications.${i}.durationDays`)}
                    />
                  )}
                </Field>
                <Field
                  label="Instructions"
                  optional
                  className="sm:col-span-2 lg:col-span-3"
                  error={e?.instructions?.message}
                >
                  {(c) => (
                    <Input
                      {...c}
                      maxLength={1000}
                      {...form.register(`medications.${i}.instructions`)}
                    />
                  )}
                </Field>
                <div className="flex items-end justify-end">
                  <Button
                    type="button"
                    variant="danger-ghost"
                    size="sm"
                    onClick={() => meds.remove(i)}
                    disabled={meds.fields.length === 1}
                  >
                    <Trash2 aria-hidden />
                    Remove
                  </Button>
                </div>
              </fieldset>
            );
          })}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <Field
            label="Advice"
            optional
            hint="Diet, rest, tests, when to come back."
            error={errors.advice?.message}
          >
            {(c) => (
              <Textarea
                {...c}
                rows={3}
                maxLength={2000}
                {...form.register("advice")}
              />
            )}
          </Field>
          {amending ? (
            <Field
              label="Reason for the change"
              hint="The patient sees this with the new version."
              error={errors.reason?.message}
              required
            >
              {(c) => (
                <Textarea
                  {...c}
                  rows={2}
                  maxLength={1000}
                  {...form.register("reason")}
                />
              )}
            </Field>
          ) : null}
        </CardContent>
      </Card>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(doneHref)}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="lg"
          loading={create.isPending || amend.isPending}
        >
          {amending
            ? "Send amended prescription"
            : "Sign and send prescription"}
        </Button>
      </div>
    </form>
  );
}
