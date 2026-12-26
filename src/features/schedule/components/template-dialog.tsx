"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { applyApiErrors } from "@/lib/forms";
import { dayKey, zoneLabel } from "@/lib/format";
import { useSaveTemplate, type ScheduleTemplate } from "../api";
import {
  BUFFERS,
  DURATIONS,
  WEEKDAYS,
  slotsThatFit,
  syncSummary,
  toMinutes,
  type Weekday,
} from "../rules";
import { ChoiceSelect } from "./choice-select";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.");
const schema = z
  .object({
    weekday: z.enum(WEEKDAYS.map(([w]) => w) as [Weekday, ...Weekday[]]),
    startTime: time,
    endTime: time,
    untilMidnight: z.boolean(),
    slotDurationMinutes: z.number(),
    bufferMinutes: z.number(),
    effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
    effectiveTo: z.union([
      z.literal(""),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    ]),
  })
  .refine(
    (v) =>
      (v.untilMidnight ? 24 * 60 : toMinutes(v.endTime)) >
      toMinutes(v.startTime),
    { path: ["endTime"], message: "End after the start time." },
  )
  .refine(
    (v) =>
      slotsThatFit(
        toMinutes(v.startTime),
        v.untilMidnight ? 24 * 60 : toMinutes(v.endTime),
        v.slotDurationMinutes,
        v.bufferMinutes,
      ) > 0,
    {
      path: ["endTime"],
      message: "Not even one slot fits in these hours.",
    },
  )
  .refine((v) => !v.effectiveTo || v.effectiveTo >= v.effectiveFrom, {
    path: ["effectiveTo"],
    message: "End on or after the start date.",
  });
type Values = z.infer<typeof schema>;

const DURATION_OPTIONS = DURATIONS.map((d) => [d, `${d} minutes`] as const);
const BUFFER_OPTIONS = BUFFERS.map(
  (b) => [b, b === 0 ? "No gap" : `${b} minutes`] as const,
);

/** Creates or edits one block of weekly hours. Saving opens or closes the matching times. */
export function TemplateDialog({
  open,
  onOpenChange,
  template,
  defaultWeekday = "MONDAY",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: ScheduleTemplate;
  defaultWeekday?: Weekday;
}) {
  const deviceZone = useViewerTimeZone();
  const tz = template?.timezone ?? deviceZone;
  const save = useSaveTemplate(template?.id);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: template
      ? {
          weekday: template.weekday,
          startTime: template.startTime,
          endTime: template.endTime === "24:00" ? "23:59" : template.endTime,
          untilMidnight: template.endTime === "24:00",
          slotDurationMinutes: template.slotDurationMinutes,
          bufferMinutes: template.bufferMinutes,
          effectiveFrom: template.effectiveFrom,
          effectiveTo: template.effectiveTo ?? "",
        }
      : {
          weekday: defaultWeekday,
          startTime: "09:00",
          endTime: "13:00",
          untilMidnight: false,
          slotDurationMinutes: 30,
          bufferMinutes: 5,
          effectiveFrom: dayKey(new Date(), deviceZone),
          effectiveTo: "",
        },
  });
  const { errors } = form.formState;
  const v = form.watch();
  const count = slotsThatFit(
    toMinutes(v.startTime || "00:00"),
    v.untilMidnight ? 1440 : toMinutes(v.endTime || "00:00"),
    v.slotDurationMinutes,
    v.bufferMinutes,
  );
  const durations = DURATION_OPTIONS.some(([d]) => d === v.slotDurationMinutes)
    ? DURATION_OPTIONS
    : [
        ...DURATION_OPTIONS,
        [v.slotDurationMinutes, `${v.slotDurationMinutes} minutes`] as const,
      ];
  const buffers = BUFFER_OPTIONS.some(([b]) => b === v.bufferMinutes)
    ? BUFFER_OPTIONS
    : [
        ...BUFFER_OPTIONS,
        [v.bufferMinutes, `${v.bufferMinutes} minutes`] as const,
      ];

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await save.mutateAsync({
        weekday: values.weekday,
        startTime: values.startTime,
        endTime: values.untilMidnight ? "24:00" : values.endTime,
        slotDurationMinutes: values.slotDurationMinutes,
        bufferMinutes: values.bufferMinutes,
        timezone: tz,
        effectiveFrom: values.effectiveFrom,
        effectiveTo: values.effectiveTo || null,
      });
      toast.success(`Weekly hours saved. ${syncSummary(result.slots)}`);
      onOpenChange(false);
    } catch (e) {
      setFormError(
        applyApiErrors(e, form.setError, [
          "weekday",
          "startTime",
          "endTime",
          "slotDurationMinutes",
          "bufferMinutes",
          "effectiveFrom",
          "effectiveTo",
        ]),
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader
          title={template ? "Edit weekly hours" : "Add weekly hours"}
          description={`Times are in ${zoneLabel(tz)} (${tz}). Times for the next two weeks open as soon as you save.`}
        />
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={formError} />
          <Field label="Day of the week" error={errors.weekday?.message}>
            {(c) => (
              <Controller
                control={form.control}
                name="weekday"
                render={({ field }) => (
                  <ChoiceSelect
                    control={c}
                    value={field.value}
                    onChange={field.onChange}
                    options={WEEKDAYS}
                  />
                )}
              />
            )}
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="From" error={errors.startTime?.message}>
              {(c) => (
                <Input
                  {...c}
                  type="time"
                  step={300}
                  {...form.register("startTime")}
                />
              )}
            </Field>
            <Field label="Until" error={errors.endTime?.message}>
              {(c) => (
                <Input
                  {...c}
                  type="time"
                  step={300}
                  disabled={v.untilMidnight}
                  {...form.register("endTime")}
                />
              )}
            </Field>
          </div>
          <label className="-mt-2 flex w-fit items-center gap-2 text-body-sm text-ink-secondary">
            <Controller
              control={form.control}
              name="untilMidnight"
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(c) => field.onChange(c === true)}
                />
              )}
            />
            Until midnight
          </label>
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Each slot"
              error={errors.slotDurationMinutes?.message}
            >
              {(c) => (
                <Controller
                  control={form.control}
                  name="slotDurationMinutes"
                  render={({ field }) => (
                    <ChoiceSelect
                      control={c}
                      value={field.value}
                      onChange={field.onChange}
                      options={durations}
                    />
                  )}
                />
              )}
            </Field>
            <Field
              label="Gap between slots"
              error={errors.bufferMinutes?.message}
            >
              {(c) => (
                <Controller
                  control={form.control}
                  name="bufferMinutes"
                  render={({ field }) => (
                    <ChoiceSelect
                      control={c}
                      value={field.value}
                      onChange={field.onChange}
                      options={buffers}
                    />
                  )}
                />
              )}
            </Field>
            <Field label="Starting" error={errors.effectiveFrom?.message}>
              {(c) => (
                <Input {...c} type="date" {...form.register("effectiveFrom")} />
              )}
            </Field>
            <Field label="Ending" optional error={errors.effectiveTo?.message}>
              {(c) => (
                <Input {...c} type="date" {...form.register("effectiveTo")} />
              )}
            </Field>
          </div>
          <p className="text-body-sm text-ink-secondary" aria-live="polite">
            {count > 0
              ? `${count} ${count === 1 ? "slot" : "slots"} each ${WEEKDAYS.find(([w]) => w === v.weekday)?.[1] ?? "week"}.`
              : "No slot fits yet."}
          </p>
          <DialogFooter>
            <Button type="submit" loading={save.isPending}>
              {template ? "Save changes" : "Add weekly hours"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
