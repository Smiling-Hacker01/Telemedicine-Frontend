"use client";

import { FileText, Paperclip } from "lucide-react";
import { DateTime } from "@/components/shared/date-time";
import { FileUpload } from "@/components/shared/file-upload";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { openAttachment, useAddAttachment, useAttachments } from "../api";

/** Reports, photos and documents shared in the consultation. */
export function AttachmentsPanel({
  consultationId,
  selfId,
  canShare,
}: {
  consultationId: string;
  selfId: string;
  canShare: boolean;
}) {
  const list = useAttachments(consultationId);
  const add = useAddAttachment(consultationId);
  return (
    <div className="flex flex-col gap-4 p-4">
      {canShare ? (
        <FileUpload
          label="Share a file"
          purpose="consultation-attachment"
          hint="Reports or photos: PDF, PNG, JPEG or WebP, up to 20 MB. Both of you can open it."
          onUploaded={async (file) => {
            await add.mutateAsync(file.id);
            toast.success(`${file.filename} shared.`);
          }}
        />
      ) : null}
      {list.isPending ? (
        <ListSkeleton rows={2} />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState icon={Paperclip} title="No files shared" className="py-6" />
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border">
          {list.data.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2.5">
              <FileText
                className="size-5 shrink-0 text-ink-tertiary"
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-sm font-medium text-ink">
                  {a.filename}
                </p>
                <p className="text-caption font-normal text-ink-tertiary">
                  {a.uploadedById === selfId ? "You" : "Shared with you"} ·{" "}
                  {formatBytes(a.sizeBytes)} ·{" "}
                  <DateTime value={a.createdAt} style="datetime" />
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  openAttachment(consultationId, a.id).catch((e) =>
                    toast.error(errorMessage(e)),
                  )
                }
              >
                Open
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
