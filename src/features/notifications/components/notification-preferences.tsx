"use client";

import { useId } from "react";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { toast } from "@/components/ui/toaster";
import { publicEnv } from "@/config/env";
import { errorMessage, type Schema } from "@/lib/api";
import { usePreferences, useUpdatePreferences } from "../api";

type Prefs = Schema<"NotificationPreferences">;
type Toggle = "bookingEmail" | "paymentEmail" | "reminderEmail" | "reminderSms";

const ROWS: Array<{
  key: Toggle;
  title: string;
  text: string;
  smsOnly?: boolean;
}> = [
  {
    key: "bookingEmail",
    title: "Booking emails",
    text: "Confirmations, changes and cancellations.",
  },
  {
    key: "paymentEmail",
    title: "Payment emails",
    text: "Receipts and refunds.",
  },
  {
    key: "reminderEmail",
    title: "Reminder emails",
    text: "A reminder before each consultation.",
  },
  {
    key: "reminderSms",
    title: "Reminder text messages",
    text: "A text before each consultation.",
    smsOnly: true,
  },
];

function Row({
  title,
  text,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  text: string;
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <label htmlFor={id} className="flex flex-col">
        <span className="text-body text-ink">{title}</span>
        <span className="text-body-sm text-ink-secondary">{text}</span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/** Email (and, when the backend sends them, text message) preferences. In-app notices are always kept. */
export function NotificationPreferences() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();

  function toggle(key: Toggle, value: boolean) {
    update.mutate({ [key]: value } as Partial<Prefs>, {
      onSuccess: () => toast.success("Preferences saved."),
      onError: (e) => toast.error(errorMessage(e)),
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Notifications</CardTitle>
          <CardDescription>
            You&apos;ll always see notices in the app. Choose what we also send
            by email.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {prefs.isPending ? (
          <ListSkeleton rows={3} />
        ) : prefs.isError ? (
          <ErrorState error={prefs.error} onRetry={() => prefs.refetch()} />
        ) : (
          <div className="divide-y divide-border">
            {ROWS.filter(
              (r) => !r.smsOnly || publicEnv.NEXT_PUBLIC_SMS_ENABLED,
            ).map((r) => (
              <Row
                key={r.key}
                title={r.title}
                text={r.text}
                checked={prefs.data[r.key]}
                disabled={update.isPending}
                onChange={(v) => toggle(r.key, v)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
