"use client";

import { XCircle } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { useCancelAppointment, type Consultation } from "../api";

export function CancelButton({
  consultation,
  viewer,
}: {
  consultation: Consultation;
  viewer: "PATIENT" | "DOCTOR";
}) {
  const cancel = useCancelAppointment(consultation.id);
  const [open, setOpen] = useState(false);
  const paid = consultation.payment?.status === "SUCCESS";
  const description =
    viewer === "PATIENT"
      ? paid
        ? "The time is released and the full amount is refunded to your original payment method. Refunds usually take 5 to 7 working days."
        : "The time is released. Nothing has been charged."
      : "The patient is told by email and, if they paid, refunded in full.";
  return (
    <>
      <Button variant="danger-ghost" onClick={() => setOpen(true)}>
        <XCircle aria-hidden />
        Cancel appointment
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Cancel this appointment?"
        description={description}
        confirmLabel="Cancel appointment"
        tone="danger"
        reason={{
          label: "Reason",
          hint:
            viewer === "DOCTOR"
              ? "The patient sees this."
              : "This helps the doctor.",
          minLength: 5,
          maxLength: 500,
        }}
        onConfirm={async (reason) => {
          await cancel.mutateAsync(reason);
          toast.success("Appointment cancelled.");
        }}
      />
    </>
  );
}
