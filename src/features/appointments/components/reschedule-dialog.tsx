"use client";

import { useRef, useState } from "react";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toaster";
import { SlotPicker, type SlotLike } from "@/features/booking";
import { isApiError, newIdempotencyKey } from "@/lib/api";
import { useReschedule, type Consultation } from "../api";

export function RescheduleDialog({
  consultation,
  open,
  onOpenChange,
}: {
  consultation: Consultation;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const reschedule = useReschedule(consultation.id);
  const [slot, setSlot] = useState<SlotLike | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = useRef<{ slotId: string; key: string } | null>(null);

  async function confirm() {
    if (!slot) return;
    setError(null);
    // One key per chosen slot: retrying the same choice can't move the booking twice.
    if (key.current?.slotId !== slot.id)
      key.current = { slotId: slot.id, key: newIdempotencyKey() };
    try {
      await reschedule.mutateAsync({
        newSlotId: slot.id,
        key: key.current.key,
      });
      toast.success("Your appointment was moved.");
      onOpenChange(false);
    } catch (e) {
      if (isApiError(e) && e.errorCode === "SLOT_UNAVAILABLE") {
        setSlot(null);
        setError("That time was just taken. Please choose another.");
      } else {
        setError(
          isApiError(e) ? e.detail : "The appointment couldn't be moved.",
        );
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader
          title="Move your appointment"
          description={
            <>
              Now booked for{" "}
              <DateTime value={consultation.scheduledStartTime} showZone />. A
              booking can be moved twice, until 2 hours before it starts. There
              is no extra charge.
            </>
          }
        />
        <SlotPicker
          doctorId={consultation.doctorId}
          value={slot?.id ?? null}
          onChange={setSlot}
          excludeId={consultation.slotId}
        />
        <FormError message={error} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Keep current time
          </Button>
          <Button
            disabled={!slot}
            loading={reschedule.isPending}
            onClick={confirm}
          >
            {slot ? (
              <>
                Move to <DateTime value={slot.startTime} style="datetime" />
              </>
            ) : (
              "Choose a time"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
