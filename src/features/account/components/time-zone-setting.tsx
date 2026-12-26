"use client";

import { useMemo } from "react";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { usePreferences, useUpdatePreferences } from "@/features/notifications";
import { errorMessage } from "@/lib/api";
import { DEFAULT_TIME_ZONE } from "@/lib/format";

function canonicalZone(zone: string): string {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions()
      .timeZone;
  } catch {
    return zone;
  }
}

/** The zone used for times in emails and reminders. Pages always show the device's zone. */
export function TimeZoneSetting() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const device = useViewerTimeZone();
  const current = prefs.data?.timeZone ?? DEFAULT_TIME_ZONE;
  // Browsers list some zones under an older alias (Chromium: Asia/Calcutta for Asia/Kolkata),
  // so make sure the saved value is always one of the options.
  const zones = useMemo(() => {
    const listed =
      typeof Intl.supportedValuesOf === "function"
        ? Intl.supportedValuesOf("timeZone")
        : [];
    return Array.from(new Set([current, ...listed])).sort();
  }, [current]);
  const sameZone = canonicalZone(device) === canonicalZone(current);

  function save(timeZone: string) {
    update.mutate(
      { timeZone },
      {
        onSuccess: () => toast.success("Time zone saved."),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Time zone for emails</CardTitle>
          <CardDescription>
            Times in emails and reminders use this zone. This device uses{" "}
            {device}.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-3">
        {prefs.isPending ? (
          <Skeleton className="h-10 w-72" />
        ) : (
          <Field label="Time zone" className="w-full max-w-xs">
            {(c) => (
              <Select
                value={current}
                onValueChange={save}
                disabled={update.isPending}
              >
                <SelectTrigger id={c.id} className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  {zones.map((z) => (
                    <SelectItem key={z} value={z}>
                      {z.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        )}
        {!sameZone && !prefs.isPending ? (
          <Button
            variant="secondary"
            onClick={() => save(device)}
            loading={update.isPending}
          >
            Use {device}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
