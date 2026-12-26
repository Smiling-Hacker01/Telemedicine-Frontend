"use client";

import { CheckCircle2, FileUp, RotateCcw, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import {
  checkFile,
  UPLOAD_PURPOSES,
  uploadFile,
  type StoredFile,
  type UploadPurpose,
} from "@/lib/uploads";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  label: string;
  hint?: string;
  purpose: UploadPurpose;
  /** A file already attached (shown instead of the picker). */
  current?: { filename: string; sizeBytes?: number | null } | null;
  onUploaded: (file: StoredFile) => void | Promise<void>;
  onRemove?: () => void;
  disabled?: boolean;
}

type State =
  | { kind: "idle" }
  | { kind: "uploading"; name: string; progress: number }
  | { kind: "error"; message: string; file?: File };

/** Picks, checks and uploads one file, with progress and a retry. */
export function FileUpload({
  label,
  hint,
  purpose,
  current,
  onUploaded,
  onRemove,
  disabled,
}: FileUploadProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const accept = UPLOAD_PURPOSES[purpose].types.join(",");

  async function start(file: File) {
    const problem = checkFile(file, purpose);
    if (problem) return setState({ kind: "error", message: problem });
    abort.current = new AbortController();
    setState({ kind: "uploading", name: file.name, progress: 0 });
    try {
      const stored = await uploadFile(
        file,
        purpose,
        (p) => setState({ kind: "uploading", name: file.name, progress: p }),
        abort.current.signal,
      );
      await onUploaded(stored);
      setState({ kind: "idle" });
    } catch (cause) {
      setState({ kind: "error", message: errorMessage(cause), file });
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium text-ink">
        {label}
      </label>
      {current && state.kind !== "uploading" ? (
        <div className="flex items-center gap-3 rounded-control border border-border bg-surface px-3 py-2.5">
          <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-sm font-medium text-ink">
              {current.filename}
            </p>
            {current.sizeBytes ? (
              <p className="text-caption text-ink-tertiary">
                {formatBytes(current.sizeBytes)}
              </p>
            ) : null}
          </div>
          {!disabled ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => input.current?.click()}
            >
              Replace
            </Button>
          ) : null}
          {onRemove && !disabled ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${current.filename}`}
              onClick={onRemove}
            >
              <X aria-hidden />
            </Button>
          ) : null}
        </div>
      ) : state.kind === "uploading" ? (
        <div className="flex flex-col gap-2 rounded-control border border-border bg-surface px-3 py-2.5">
          <div className="flex items-center justify-between gap-3 text-body-sm">
            <span className="truncate">{state.name}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => abort.current?.abort()}
            >
              Cancel
            </Button>
          </div>
          <div
            role="progressbar"
            aria-label={`Uploading ${state.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(state.progress * 100)}
            className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full bg-primary transition-[width]"
              style={{ width: `${Math.round(state.progress * 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => input.current?.click()}
          className={cn(
            "flex items-center gap-3 rounded-control border border-dashed border-border-strong bg-surface px-3 py-3 text-left hover:bg-surface-muted disabled:opacity-55",
            state.kind === "error" && "border-danger",
          )}
          aria-describedby={`${id}-hint`}
        >
          <FileUp className="size-5 shrink-0 text-ink-tertiary" aria-hidden />
          <span className="text-body-sm text-ink">Choose a file</span>
        </button>
      )}
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void start(file);
        }}
      />
      {state.kind === "error" ? (
        <div
          className="flex items-center gap-2 text-caption font-medium text-danger"
          role="alert"
        >
          {state.message}
          {state.file ? (
            <Button
              variant="link"
              size="sm"
              className="h-auto text-caption"
              onClick={() => state.file && start(state.file)}
            >
              <RotateCcw aria-hidden />
              Try again
            </Button>
          ) : null}
        </div>
      ) : (
        <p
          id={`${id}-hint`}
          className="text-caption font-normal text-ink-tertiary"
        >
          {hint ??
            `PDF or image, up to ${UPLOAD_PURPOSES[purpose].maxBytes / (1024 * 1024)} MB.`}
        </p>
      )}
    </div>
  );
}
