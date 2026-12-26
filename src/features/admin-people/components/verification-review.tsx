"use client";

import { BadgeCheck, ExternalLink, FileText, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DateTime } from "@/components/shared/date-time";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { doctorName, formatBytes } from "@/lib/format";
import { openFile } from "@/lib/uploads";
import {
  useApproveVerification,
  useRejectVerification,
  useVerificationRequest,
  type AdminVerification,
} from "../api";

const DOCUMENTS = [
  ["licenseFile", "Medical registration certificate"],
  ["degreeFile", "Degree certificate"],
  ["governmentIdFile", "Government photo ID"],
] as const;

type Doc = NonNullable<AdminVerification["licenseFile"]>;

function DocumentRow({ label, doc }: { label: string; doc: Doc | null }) {
  const [busy, setBusy] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
      <FileText className="size-5 shrink-0 text-ink-tertiary" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm font-medium text-ink">{label}</span>
        <span className="truncate text-caption text-ink-secondary">
          {doc
            ? `${doc.filename}${doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ""}`
            : "Not provided"}
        </span>
      </div>
      {doc && doc.status !== "READY" ? (
        <Badge tone="danger">{doc.status.toLowerCase()}</Badge>
      ) : null}
      {doc?.status === "READY" ? (
        <Button
          variant="secondary"
          size="sm"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await openFile(doc.id);
            } catch (e) {
              toast.error(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <ExternalLink aria-hidden />
          Open
        </Button>
      ) : null}
    </li>
  );
}

/** One verification request: the details, the documents, and approve or reject. */
export function VerificationReview({ id }: { id: string }) {
  const router = useRouter();
  const q = useVerificationRequest(id);
  const approve = useApproveVerification(id);
  const reject = useRejectVerification(id);
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);

  if (q.isPending) return <ListSkeleton rows={5} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data;
  const name = doctorName(r.doctor);
  const licenceChanged =
    r.licenseNumber !== null &&
    r.licenseNumber !== r.doctor.currentLicenseNumber;
  const waiting = r.status === "SUBMITTED";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        back={{ href: "/admin/verifications", label: "Verifications" }}
        title={name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="verification" status={r.status} />
            <span>{r.doctor.email}</span>
          </span>
        }
        actions={
          waiting ? (
            <>
              <Button variant="secondary" onClick={() => setDialog("reject")}>
                <XCircle aria-hidden />
                Reject
              </Button>
              <Button
                onClick={() => setDialog("approve")}
                disabled={licenceChanged}
              >
                <BadgeCheck aria-hidden />
                Approve
              </Button>
            </>
          ) : null
        }
      />
      {licenceChanged ? (
        <Notice
          tone="warning"
          title="The licence number changed after this was sent"
        >
          Sent with {r.licenseNumber}; the profile now says{" "}
          {r.doctor.currentLicenseNumber}. Reject it so the doctor can send a
          new request.
        </Notice>
      ) : null}
      {r.status === "REJECTED" && r.rejectionReason ? (
        <Notice tone="danger" title="Rejected">
          {r.rejectionReason}
        </Notice>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Registration</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-3 text-body-sm sm:grid-cols-[max-content_1fr]">
              <dt className="text-ink-tertiary">Licence number</dt>
              <dd className="font-mono text-ink">{r.licenseNumber ?? "—"}</dd>
              <dt className="text-ink-tertiary">Council</dt>
              <dd className="text-ink">{r.registrationCouncil ?? "—"}</dd>
              <dt className="text-ink-tertiary">Year</dt>
              <dd className="text-ink tabular">{r.registrationYear ?? "—"}</dd>
              <dt className="text-ink-tertiary">Sent</dt>
              <dd className="text-ink">
                {r.submittedAt ? <DateTime value={r.submittedAt} /> : "Not yet"}
              </dd>
              {r.reviewedAt ? (
                <>
                  <dt className="text-ink-tertiary">Reviewed</dt>
                  <dd className="text-ink">
                    <DateTime value={r.reviewedAt} />
                  </dd>
                </>
              ) : null}
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border">
              {DOCUMENTS.map(([field, label]) => (
                <DocumentRow key={field} label={label} doc={r[field]} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      <ConfirmDialog
        open={dialog === "approve"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Approve ${name}?`}
        description="They get the verified badge and patients can book them."
        confirmLabel="Approve"
        reason={{
          label: "Note for the record",
          hint: "Optional. Kept with the request.",
          required: false,
          maxLength: 1000,
        }}
        onConfirm={async (note) => {
          await approve.mutateAsync(note.trim());
          toast.success(`${name} is now verified.`);
          router.push("/admin/verifications");
        }}
      />
      <ConfirmDialog
        open={dialog === "reject"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reject this request?"
        description="The doctor reads your reason and can send a new request."
        confirmLabel="Reject"
        tone="danger"
        reason={{
          label: "Reason (the doctor reads this)",
          hint: "Say exactly what to fix. At least 10 characters.",
          minLength: 10,
          maxLength: 1000,
        }}
        onConfirm={async (reason) => {
          await reject.mutateAsync(reason.trim());
          toast.success("Request rejected.");
          router.push("/admin/verifications");
        }}
      />
    </div>
  );
}
