"use client";

import { useState } from "react";
import { DateTime } from "@/components/shared/date-time";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { useSaveNotes, type Consultation } from "../api";

const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

export function notesEditable(c: Consultation, now = Date.now()): boolean {
  if (c.status === "IN_PROGRESS") return true;
  if (c.status === "COMPLETED" && c.actualEndTime)
    return now - new Date(c.actualEndTime).getTime() < EDIT_WINDOW_MS;
  return false;
}

/** The doctor's private notes. Written during the consultation, editable for 24 hours after it ends. */
export function ClinicalNotes({
  consultation,
}: {
  consultation: Consultation;
}) {
  const save = useSaveNotes(consultation.id);
  const [text, setText] = useState(consultation.clinicalNotes ?? "");
  const [error, setError] = useState<string | null>(null);
  const editable = notesEditable(consultation);
  const dirty = text.trim() !== (consultation.clinicalNotes ?? "").trim();

  return (
    <div className="flex flex-col gap-3">
      <Field
        label="Clinical notes"
        hint={
          editable
            ? "Only you can see these. They are stored encrypted."
            : consultation.status === "SCHEDULED"
              ? "You can write notes once the consultation starts."
              : "Notes are locked 24 hours after the consultation ends."
        }
      >
        {(c) => (
          <Textarea
            {...c}
            rows={8}
            maxLength={5000}
            value={text}
            disabled={!editable}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </Field>
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption font-normal text-ink-tertiary">
          {consultation.clinicalNotesUpdatedAt ? (
            <>
              Saved <DateTime value={consultation.clinicalNotesUpdatedAt} />
            </>
          ) : null}
        </span>
        {editable ? (
          <Button
            size="sm"
            disabled={!dirty || !text.trim()}
            loading={save.isPending}
            onClick={async () => {
              setError(null);
              try {
                await save.mutateAsync(text.trim());
                toast.success("Notes saved.");
              } catch (e) {
                setError(errorMessage(e));
              }
            }}
          >
            Save notes
          </Button>
        ) : null}
      </div>
    </div>
  );
}
