"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Names the consequence in plain words. */
  description: ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger";
  /** When the API needs a reason, ask for it here. */
  reason?: {
    label: string;
    hint?: string;
    minLength?: number;
    maxLength?: number;
    required?: boolean;
  };
  children?: ReactNode;
  onConfirm: (reason: string) => Promise<unknown>;
}

/** Confirms a consequential action; stays open and shows the error if it fails. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  tone = "primary",
  reason,
  children,
  onConfirm,
}: ConfirmDialogProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const min = reason?.minLength ?? (reason?.required === false ? 0 : 3);
  const tooShort = reason ? text.trim().length < min : false;

  async function submit() {
    if (reason && tooShort) {
      setError(min > 0 ? `Please write at least ${min} characters.` : null);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(text.trim());
      setText("");
      onOpenChange(false);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) {
          setError(null);
          setText("");
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader title={title} description={description} />
        {children}
        {reason ? (
          <Field
            label={reason.label}
            hint={reason.hint}
            error={error ?? undefined}
            required={reason.required !== false}
          >
            {(control) => (
              <Textarea
                {...control}
                value={text}
                maxLength={reason.maxLength ?? 500}
                onChange={(e) => setText(e.target.value)}
                rows={3}
              />
            )}
          </Field>
        ) : error ? (
          <p role="alert" className="text-body-sm text-danger">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Keep as is
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={submit}
            loading={busy}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
