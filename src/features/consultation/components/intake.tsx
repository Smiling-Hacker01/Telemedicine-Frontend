"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardList } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { TagInput } from "@/components/shared/tag-input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { isApiError, type Schema } from "@/lib/api";
import { applyApiErrors } from "@/lib/forms";
import { useIntake, useSubmitIntake } from "../api";

const schema = z.object({
  symptoms: z
    .string()
    .trim()
    .min(3, "Describe your symptoms in a few words.")
    .max(2000),
  duration: z
    .string()
    .trim()
    .min(1, "Say how long this has been going on.")
    .max(200),
  currentMedicines: z.array(z.string()).max(50),
  allergies: z.array(z.string()).max(50),
  notes: z.string().trim().max(2000),
});
type Values = z.infer<typeof schema>;

/** The patient's pre-visit form. It can be sent once, before the consultation. */
export function IntakeForm({
  consultationId,
  onDone,
}: {
  consultationId: string;
  onDone?: () => void;
}) {
  const submit = useSubmitIntake(consultationId);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      symptoms: "",
      duration: "",
      currentMedicines: [],
      allergies: [],
      notes: "",
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ notes, ...values }) => {
    setFormError(null);
    try {
      await submit.mutateAsync({ ...values, notes: notes ? notes : null });
      toast.success("Sent to your doctor.");
      onDone?.();
    } catch (e) {
      if (
        isApiError(e) &&
        (e.errorCode === "INTAKE_CLOSED" ||
          e.errorCode === "INTAKE_ALREADY_SUBMITTED")
      )
        return setFormError(e.detail);
      setFormError(
        applyApiErrors(e, form.setError, [
          "symptoms",
          "duration",
          "currentMedicines",
          "allergies",
          "notes",
        ]),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field
        label="What symptoms do you have?"
        error={errors.symptoms?.message}
        required
      >
        {(c) => (
          <Textarea
            {...c}
            rows={4}
            maxLength={2000}
            {...form.register("symptoms")}
          />
        )}
      </Field>
      <Field
        label="Since when?"
        hint="For example: 3 days, since last week."
        error={errors.duration?.message}
        required
      >
        {(c) => <Input {...c} maxLength={200} {...form.register("duration")} />}
      </Field>
      <Field
        label="Medicines you take now"
        optional
        hint="Add each medicine separately."
      >
        {(c) => (
          <Controller
            control={form.control}
            name="currentMedicines"
            render={({ field }) => (
              <TagInput
                {...c}
                itemLabel="Medicines"
                value={field.value}
                onChange={field.onChange}
                placeholder="Medicine name and dose"
              />
            )}
          />
        )}
      </Field>
      <Field
        label="Allergies"
        optional
        hint="Medicines, foods or anything else."
      >
        {(c) => (
          <Controller
            control={form.control}
            name="allergies"
            render={({ field }) => (
              <TagInput
                {...c}
                itemLabel="Allergies"
                value={field.value}
                onChange={field.onChange}
                placeholder="For example: penicillin"
              />
            )}
          />
        )}
      </Field>
      <Field label="Anything else?" optional error={errors.notes?.message}>
        {(c) => (
          <Textarea
            {...c}
            rows={3}
            maxLength={2000}
            {...form.register("notes")}
          />
        )}
      </Field>
      <p className="text-caption font-normal text-ink-secondary">
        Only your doctor sees this. You can send it once.
      </p>
      <Button type="submit" loading={submit.isPending} className="self-start">
        Send to doctor
      </Button>
    </form>
  );
}

function List({ items }: { items: string[] }) {
  return items.length ? (
    <ul className="list-disc pl-5">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  ) : (
    <p className="text-ink-tertiary">None given</p>
  );
}

export function IntakeView({
  intake,
}: {
  intake: Schema<"ConsultationIntake">;
}) {
  return (
    <dl className="flex flex-col gap-3 text-body-sm text-ink">
      <div>
        <dt className="font-semibold">Symptoms</dt>
        <dd className="whitespace-pre-wrap text-ink-secondary">
          {intake.symptoms}
        </dd>
      </div>
      <div>
        <dt className="font-semibold">Since</dt>
        <dd className="text-ink-secondary">{intake.duration}</dd>
      </div>
      <div>
        <dt className="font-semibold">Current medicines</dt>
        <dd className="text-ink-secondary">
          <List items={intake.currentMedicines} />
        </dd>
      </div>
      <div>
        <dt className="font-semibold">Allergies</dt>
        <dd className="text-ink-secondary">
          <List items={intake.allergies} />
        </dd>
      </div>
      {intake.notes ? (
        <div>
          <dt className="font-semibold">Notes</dt>
          <dd className="whitespace-pre-wrap text-ink-secondary">
            {intake.notes}
          </dd>
        </div>
      ) : null}
      <p className="text-caption font-normal text-ink-tertiary">
        Sent <DateTime value={intake.submittedAt} />
      </p>
    </dl>
  );
}

/** The submitted form, or a note that there is none. */
export function IntakeSummary({
  consultationId,
  hasIntake,
  viewer,
}: {
  consultationId: string;
  hasIntake: boolean;
  viewer: "PATIENT" | "DOCTOR";
}) {
  const intake = useIntake(consultationId, hasIntake);
  if (!hasIntake) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No pre-visit form"
        description={
          viewer === "DOCTOR"
            ? "The patient hasn't sent symptoms or medicines before the visit."
            : "You didn't send a pre-visit form."
        }
        className="py-6"
      />
    );
  }
  if (intake.isPending) return <ListSkeleton rows={2} />;
  if (intake.isError)
    return <ErrorState error={intake.error} onRetry={() => intake.refetch()} />;
  return <IntakeView intake={intake.data} />;
}
