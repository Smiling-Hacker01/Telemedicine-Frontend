"use client";

import { CheckCircle2, PlayCircle, UserX } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { errorMessage, isApiError } from "@/lib/api";
import { useChangeStatus, type Consultation } from "../api";
import { isRoomOpen } from "../rules";

/** Start, complete or mark as missed. Each matches a transition the backend allows a doctor. */
export function DoctorActions({
  consultation,
}: {
  consultation: Consultation;
}) {
  const change = useChangeStatus(consultation.id);
  const [confirm, setConfirm] = useState<"complete" | "no-show" | null>(null);
  const started =
    Date.now() >= new Date(consultation.scheduledStartTime).getTime();

  async function run(
    status: "IN_PROGRESS" | "COMPLETED" | "NO_SHOW",
    success: string,
  ) {
    try {
      await change.mutateAsync({ status });
      toast.success(success);
    } catch (e) {
      if (isApiError(e) && e.errorCode === "CONCURRENCY_CONFLICT") {
        toast.error(
          "This consultation changed in the meantime. It has been reloaded.",
        );
        return;
      }
      throw e;
    }
  }

  if (consultation.status === "SCHEDULED") {
    return (
      <div className="flex flex-wrap gap-2">
        {/* The API lets a doctor start at any time. Starting is offered only
            once the room opens, so a visit is not started early by mistake. */}
        {isRoomOpen(consultation) ? (
          <Button
            onClick={() =>
              run("IN_PROGRESS", "Consultation started.").catch((e) =>
                toast.error(errorMessage(e)),
              )
            }
            loading={change.isPending}
          >
            <PlayCircle aria-hidden />
            Start consultation
          </Button>
        ) : null}
        {started ? (
          <Button variant="secondary" onClick={() => setConfirm("no-show")}>
            <UserX aria-hidden />
            Patient didn&apos;t join
          </Button>
        ) : null}
        <ConfirmDialog
          open={confirm === "no-show"}
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Mark as missed?"
          description="The appointment is closed as a no-show. This can't be undone."
          confirmLabel="Mark as missed"
          tone="danger"
          onConfirm={() => run("NO_SHOW", "Marked as missed.")}
        />
      </div>
    );
  }
  if (consultation.status === "IN_PROGRESS") {
    return (
      <>
        <Button onClick={() => setConfirm("complete")}>
          <CheckCircle2 aria-hidden />
          Complete consultation
        </Button>
        <ConfirmDialog
          open={confirm === "complete"}
          onOpenChange={(o) => !o && setConfirm(null)}
          title="Complete this consultation?"
          description="The call and chat close for both of you. You can still write the prescription, and edit your notes for 24 hours."
          confirmLabel="Complete"
          onConfirm={() => run("COMPLETED", "Consultation completed.")}
        />
      </>
    );
  }
  return null;
}
