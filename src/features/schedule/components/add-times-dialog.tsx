"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";
import { applyApiErrors } from "@/lib/forms";
import { dayKey, zoneLabel } from "@/lib/format";
import { useAddSlot, useAddSlots } from "../api";
import {
  BUFFERS,
  DURATIONS,
  deviceInstant,
  hourLabel,
  slotsThatFit,
  toMinutes,
} from "../rules";
import { ChoiceSelect } from "./choice-select";

const HOURS_FROM = Array.from(
  { length: 24 },
  (_, h) => [h, hourLabel(h)] as const,
);
const HOURS_TO = Array.from(
  { length: 24 },
  (_, i) => [i + 1, hourLabel(i + 1)] as const,
);
const DURATION_OPTIONS = DURATIONS.map((d) => [d, `${d} minutes`] as const);
const BUFFER_OPTIONS = BUFFERS.map(
  (b) => [b, b === 0 ? "No gap" : `${b} minutes`] as const,
);

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");

const blockSchema = z
  .object({
    date,
    startHour: z.number(),
    endHour: z.number(),
    slotDurationMinutes: z.number(),
    bufferMinutes: z.number(),
  })
  .refine((v) => v.endHour > v.startHour, {
    path: ["endHour"],
    message: "End after the start time.",
  })
  .refine(
    (v) =>
      slotsThatFit(
        v.startHour * 60,
        v.endHour * 60,
        v.slotDurationMinutes,
        v.bufferMinutes,
      ) > 0,
    {
      path: ["endHour"],
      message: "Not even one slot fits in these hours.",
    },
  );
type BlockValues = z.infer<typeof blockSchema>;

const time = z.string().regex(/^\d{2}:\d{2}$/, "Choose a time.");
const singleSchema = z
  .object({ date, start: time, end: time })
  .refine((v) => toMinutes(v.end) - toMinutes(v.start) >= 15, {
    path: ["end"],
    message: "A slot is at least 15 minutes.",
  })
  .refine((v) => toMinutes(v.end) - toMinutes(v.start) <= 240, {
    path: ["end"],
    message: "A slot is at most 4 hours.",
  })
  .refine(
    (v) => new Date(deviceInstant(v.date, v.start)).getTime() > Date.now(),
    { path: ["start"], message: "Choose a time in the future." },
  );
type SingleValues = z.infer<typeof singleSchema>;

/** Adds open times: a block of slots on one day, or a single slot. */
export function AddTimesDialog({
  open,
  onOpenChange,
  initialDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDate: string;
}) {
  const tz = useViewerTimeZone();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader
          title="Add open times"
          description={`Times are in ${zoneLabel(tz)} (${tz}).`}
        />
        <Tabs defaultValue="block">
          <TabsList>
            <TabsTrigger value="block">Several on one day</TabsTrigger>
            <TabsTrigger value="single">One time</TabsTrigger>
          </TabsList>
          <TabsContent value="block">
            <BlockForm
              initialDate={initialDate}
              timeZone={tz}
              onDone={() => onOpenChange(false)}
            />
          </TabsContent>
          <TabsContent value="single">
            <SingleForm
              initialDate={initialDate}
              onDone={() => onOpenChange(false)}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function BlockForm({
  initialDate,
  timeZone,
  onDone,
}: {
  initialDate: string;
  timeZone: string;
  onDone: () => void;
}) {
  const add = useAddSlots();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<BlockValues>({
    resolver: zodResolver(blockSchema),
    defaultValues: {
      date: initialDate,
      startHour: 9,
      endHour: 13,
      slotDurationMinutes: 30,
      bufferMinutes: 5,
    },
  });
  const { errors } = form.formState;
  const v = form.watch();
  const count = slotsThatFit(
    v.startHour * 60,
    v.endHour * 60,
    v.slotDurationMinutes,
    v.bufferMinutes,
  );

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await add.mutateAsync({ ...values, timezone: timeZone });
      const added = result.created + result.reactivated;
      toast.success(
        `${added} ${added === 1 ? "time" : "times"} added.${result.skipped ? ` ${result.skipped} skipped because ${result.skipped === 1 ? "it overlaps" : "they overlap"} existing times.` : ""}`,
      );
      onDone();
    } catch (e) {
      setFormError(
        applyApiErrors(e, form.setError, [
          "date",
          "startHour",
          "endHour",
          "slotDurationMinutes",
          "bufferMinutes",
        ]),
      );
    }
  });

  const select = <
    K extends "startHour" | "endHour" | "slotDurationMinutes" | "bufferMinutes",
  >(
    name: K,
    label: string,
    options: ReadonlyArray<readonly [number, string]>,
  ) => (
    <Field label={label} error={errors[name]?.message}>
      {(c) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <ChoiceSelect
              control={c}
              value={field.value}
              onChange={field.onChange}
              options={options}
            />
          )}
        />
      )}
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field label="Day" error={errors.date?.message}>
        {(c) => (
          <Input
            {...c}
            type="date"
            min={dayKey(new Date(), timeZone)}
            {...form.register("date")}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        {select("startHour", "From", HOURS_FROM)}
        {select("endHour", "Until", HOURS_TO)}
        {select("slotDurationMinutes", "Each slot", DURATION_OPTIONS)}
        {select("bufferMinutes", "Gap between slots", BUFFER_OPTIONS)}
      </div>
      <p className="text-body-sm text-ink-secondary" aria-live="polite">
        {count > 0
          ? `Up to ${count} ${count === 1 ? "slot" : "slots"}. Times already past, or overlapping times you have, are skipped.`
          : "No slot fits yet."}
      </p>
      <DialogFooter>
        <Button type="submit" loading={add.isPending}>
          Add times
        </Button>
      </DialogFooter>
    </form>
  );
}

function SingleForm({
  initialDate,
  onDone,
}: {
  initialDate: string;
  onDone: () => void;
}) {
  const add = useAddSlot();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SingleValues>({
    resolver: zodResolver(singleSchema),
    defaultValues: { date: initialDate, start: "10:00", end: "10:30" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await add.mutateAsync({
        startTime: deviceInstant(v.date, v.start),
        endTime: deviceInstant(v.date, v.end),
      });
      toast.success("Time added.");
      onDone();
    } catch (e) {
      setFormError(applyApiErrors(e, form.setError, []));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field label="Day" error={errors.date?.message}>
        {(c) => <Input {...c} type="date" {...form.register("date")} />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Starts" error={errors.start?.message}>
          {(c) => (
            <Input {...c} type="time" step={300} {...form.register("start")} />
          )}
        </Field>
        <Field label="Ends" error={errors.end?.message}>
          {(c) => (
            <Input {...c} type="time" step={300} {...form.register("end")} />
          )}
        </Field>
      </div>
      <DialogFooter>
        <Button type="submit" loading={add.isPending}>
          Add time
        </Button>
      </DialogFooter>
    </form>
  );
}
