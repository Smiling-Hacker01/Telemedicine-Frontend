"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, FileText, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { DateTime } from "@/components/shared/date-time";
import { FileUpload } from "@/components/shared/file-upload";
import { FormError } from "@/components/shared/form-error";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { EmailVerificationNotice } from "@/features/auth";
import { errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { applyApiErrors } from "@/lib/forms";
import { openFile } from "@/lib/uploads";
import { useSessionUser } from "@/lib/session/context";
import {
  useStartVerification,
  useSubmitVerification,
  useUpdateVerification,
  useVerificationRequests,
  type OwnDoctor,
  type VerificationRequest,
} from "../api";
import { registrationSchema, type RegistrationValues } from "../schemas";

const DOCUMENTS = [
  {
    field: "licenseFile",
    idField: "licenseFileId",
    label: "Medical registration certificate",
  },
  { field: "degreeFile", idField: "degreeFileId", label: "Degree certificate" },
  {
    field: "governmentIdFile",
    idField: "governmentIdFileId",
    label: "Government photo ID",
  },
] as const;

type StoredDoc = NonNullable<VerificationRequest["licenseFile"]>;

/** What's still needed before a draft can be submitted (mirrors missingForSubmission on the backend). */
export function missingForSubmission(r: VerificationRequest): string[] {
  const missing: string[] = [];
  if (!r.registrationCouncil) missing.push("the registration council");
  if (r.registrationYear === null) missing.push("the registration year");
  for (const d of DOCUMENTS)
    if (r[d.field]?.status !== "READY") missing.push(d.label.toLowerCase());
  return missing;
}

/** The doctor's verification: start a request, add documents, submit, and follow the review. */
export function VerificationPanel({ doctor }: { doctor: OwnDoctor }) {
  const requests = useVerificationRequests();
  const start = useStartVerification();

  if (requests.isPending) return <ListSkeleton rows={3} />;
  if (requests.isError)
    return (
      <ErrorState error={requests.error} onRetry={() => requests.refetch()} />
    );

  const list = requests.data;
  const open = list.find(
    (r) => r.status === "DRAFT" || r.status === "SUBMITTED",
  );
  const past = list.filter((r) => r !== open);
  const lastRejected = !open
    ? list.find((r) => r.status === "REJECTED")
    : undefined;

  return (
    <div className="flex flex-col gap-5">
      {doctor.isVerified ? (
        <Card>
          <CardContent className="flex items-start gap-3 pt-5">
            <BadgeCheck
              className="mt-0.5 size-6 shrink-0 text-success"
              aria-hidden
            />
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-ink">
                Your registration is verified
              </p>
              <p className="text-body-sm text-ink-secondary">
                Patients see the verified badge on your profile and can book
                you.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : open?.status === "DRAFT" ? (
        <DraftEditor key={open.id} request={open} />
      ) : open?.status === "SUBMITTED" ? (
        <UnderReview request={open} />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-1">
              <CardTitle>Verify your registration</CardTitle>
              <CardDescription>
                Patients can book only verified doctors. Our team checks your
                registration and documents, usually within two working days.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {lastRejected ? (
              <Notice tone="danger" title="Your last request wasn't approved">
                {lastRejected.rejectionReason ?? "No reason was given."} Fix
                this and send a new request.
              </Notice>
            ) : null}
            <ul className="flex flex-col gap-2 text-body-sm text-ink-secondary">
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                Your medical council and year of registration
              </li>
              {DOCUMENTS.map((d) => (
                <li key={d.field} className="flex items-center gap-2">
                  <FileText className="size-4 text-primary" aria-hidden />
                  {d.label} (PDF, PNG or JPEG, up to 10 MB)
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="justify-end">
            <Button
              loading={start.isPending}
              onClick={() =>
                start.mutate(undefined, {
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              {lastRejected ? "Start a new request" : "Start verification"}
            </Button>
          </CardFooter>
        </Card>
      )}
      {past.length ? <History requests={past} /> : null}
    </div>
  );
}

function DocumentLink({ doc }: { doc: StoredDoc }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex max-w-full items-center gap-1.5 rounded-control text-left text-body-sm font-medium text-primary hover:underline disabled:opacity-60"
      disabled={busy}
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
      <FileText className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{doc.filename}</span>
      {doc.sizeBytes ? (
        <span className="shrink-0 font-normal text-ink-tertiary">
          {formatBytes(doc.sizeBytes)}
        </span>
      ) : null}
    </button>
  );
}

function UnderReview({ request }: { request: VerificationRequest }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle className="flex items-center gap-2">
            Verification{" "}
            <StatusBadge kind="verification" status={request.status} />
          </CardTitle>
          <CardDescription>
            Sent{" "}
            {request.submittedAt ? (
              <DateTime value={request.submittedAt} style="date" />
            ) : null}
            . We&apos;ll email you when it has been reviewed.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-6 gap-y-3 text-body-sm sm:grid-cols-[max-content_1fr]">
          <dt className="text-ink-tertiary">Licence number</dt>
          <dd className="text-ink">{request.licenseNumber ?? "—"}</dd>
          <dt className="text-ink-tertiary">Registration council</dt>
          <dd className="text-ink">{request.registrationCouncil}</dd>
          <dt className="text-ink-tertiary">Year of registration</dt>
          <dd className="text-ink tabular">{request.registrationYear}</dd>
          {DOCUMENTS.map((d) => {
            const doc = request[d.field];
            return (
              <div key={d.field} className="contents">
                <dt className="text-ink-tertiary">{d.label}</dt>
                <dd className="min-w-0">
                  {doc ? <DocumentLink doc={doc} /> : "—"}
                </dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}

function DraftEditor({ request }: { request: VerificationRequest }) {
  const router = useRouter();
  const user = useSessionUser();
  const update = useUpdateVerification(request.id);
  const submit = useSubmitVerification(request.id);
  const [formError, setFormError] = useState<string | null>(null);
  const initial: RegistrationValues = {
    registrationCouncil: request.registrationCouncil ?? "",
    registrationYear:
      request.registrationYear === null ? "" : String(request.registrationYear),
  };
  const form = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: initial,
  });
  const { errors, isDirty } = form.formState;

  async function saveDetails(v: RegistrationValues): Promise<boolean> {
    try {
      const saved = await update.mutateAsync({
        registrationCouncil: v.registrationCouncil || null,
        registrationYear: v.registrationYear
          ? Number(v.registrationYear)
          : null,
      });
      form.reset({
        registrationCouncil: saved.registrationCouncil ?? "",
        registrationYear:
          saved.registrationYear === null ? "" : String(saved.registrationYear),
      });
      return true;
    } catch (e) {
      setFormError(
        applyApiErrors(e, form.setError, [
          "registrationCouncil",
          "registrationYear",
        ]),
      );
      return false;
    }
  }

  const onSave = form.handleSubmit(async (v) => {
    setFormError(null);
    if (await saveDetails(v)) toast.success("Saved.");
  });

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    if (isDirty && !(await saveDetails(v))) return;
    try {
      await submit.mutateAsync();
      toast.success("Sent for review.");
      router.refresh();
    } catch (e) {
      setFormError(errorMessage(e));
    }
  });

  // What the server holds, with unsaved field edits counted as filled in.
  const typed = form.watch();
  const missing = missingForSubmission({
    ...request,
    registrationCouncil: typed.registrationCouncil || null,
    registrationYear: typed.registrationYear
      ? Number(typed.registrationYear)
      : null,
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              Verification <StatusBadge kind="verification" status="DRAFT" />
            </CardTitle>
            <CardDescription>
              Your changes are kept as you go. Send the request when everything
              is in.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <FormError message={formError} />
          {!user.emailVerified ? (
            <EmailVerificationNotice
              email={user.email}
              reason="You can send the request once your email address is confirmed."
            />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-[10rem_auto] sm:items-start">
            <Field
              label="Registration council"
              hint="For example, Central Council of Indian Medicine."
              error={errors.registrationCouncil?.message}
              className="sm:col-span-2"
            >
              {(c) => (
                <Input
                  {...c}
                  maxLength={200}
                  {...form.register("registrationCouncil")}
                />
              )}
            </Field>
            <Field
              label="Year of registration"
              error={errors.registrationYear?.message}
            >
              {(c) => (
                <Input
                  {...c}
                  inputMode="numeric"
                  maxLength={4}
                  {...form.register("registrationYear")}
                />
              )}
            </Field>
            <Button
              type="button"
              variant="secondary"
              className="sm:mt-[1.625rem]"
              onClick={onSave}
              loading={update.isPending && isDirty}
              disabled={!isDirty}
            >
              Save
            </Button>
          </div>
          <div className="flex flex-col gap-4">
            {DOCUMENTS.map((d) => {
              const doc = request[d.field];
              const usable =
                doc && (doc.status === "READY" || doc.status === "PENDING");
              return (
                <FileUpload
                  key={d.field}
                  label={d.label}
                  purpose="doctor-verification"
                  current={usable ? doc : null}
                  hint={
                    doc && !usable
                      ? "The file added earlier can't be used. Upload it again."
                      : undefined
                  }
                  onUploaded={async (file) => {
                    await update.mutateAsync({ [d.idField]: file.id });
                  }}
                  onRemove={() =>
                    update.mutate(
                      { [d.idField]: null },
                      { onError: (e) => toast.error(errorMessage(e)) },
                    )
                  }
                  disabled={submit.isPending}
                />
              );
            })}
          </div>
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-3">
          <p className="text-caption text-ink-tertiary" aria-live="polite">
            {missing.length
              ? `Still needed: ${missing.join(", ")}.`
              : "Everything is in. You can send it now."}
          </p>
          <Button
            type="submit"
            loading={submit.isPending}
            disabled={missing.length > 0 || !user.emailVerified}
          >
            Send for review
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}

function History({ requests }: { requests: VerificationRequest[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Earlier requests</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {requests.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center gap-2 text-body-sm">
                <StatusBadge kind="verification" status={r.status} />
                <span className="text-ink-secondary">
                  {r.reviewedAt ? (
                    <>
                      Reviewed <DateTime value={r.reviewedAt} style="date" />
                    </>
                  ) : (
                    <>
                      Started <DateTime value={r.createdAt} style="date" />
                    </>
                  )}
                </span>
              </div>
              {r.rejectionReason ? (
                <p className="text-body-sm text-ink-secondary">
                  {r.rejectionReason}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
