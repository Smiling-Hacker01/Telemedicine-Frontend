"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DateTime } from "@/components/shared/date-time";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SlotLike } from "../slots";
import { SlotPicker } from "./slot-picker";

/** The booking card on a doctor's public profile: pick a time, then confirm (sign-in first if needed). */
export function BookFromProfile({
  doctorId,
  bookable,
}: {
  doctorId: string;
  bookable: boolean;
}) {
  const router = useRouter();
  const [slot, setSlot] = useState<SlotLike | null>(null);
  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Book a consultation</CardTitle>
          <CardDescription>
            Choose a time. You&apos;ll confirm and pay on the next step.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {bookable ? (
          <>
            <SlotPicker
              doctorId={doctorId}
              value={slot?.id ?? null}
              onChange={setSlot}
            />
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <p className="text-body-sm text-ink-secondary" aria-live="polite">
                {slot ? (
                  <>
                    Selected:{" "}
                    <DateTime
                      value={slot.startTime}
                      showZone
                      className="font-medium text-ink"
                    />
                  </>
                ) : (
                  "No time selected yet."
                )}
              </p>
              <Button
                size="lg"
                block
                disabled={!slot}
                onClick={() =>
                  slot &&
                  router.push(
                    `/patient/book?doctorId=${doctorId}&slotId=${slot.id}`,
                  )
                }
              >
                Continue
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </>
        ) : (
          <p className="text-body-sm text-ink-secondary">
            This doctor isn&apos;t taking bookings yet. Doctors can be booked
            once their credentials are verified.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
