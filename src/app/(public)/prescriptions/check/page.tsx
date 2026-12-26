import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { PrescriptionCheckForm } from "@/features/prescriptions";
import { verifyPrescription } from "@/features/prescriptions/server";
import { DEFAULT_TIME_ZONE, formatDate, titledDoctor } from "@/lib/format";

export const metadata: Metadata = {
  title: "Check a prescription",
  description:
    "Confirm that a Divish Telemedicine prescription is genuine and current.",
};

const UUID = /^[0-9a-f-]{36}$/i;
const DIGEST = /^[0-9a-f]{64}$/;

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; digest?: string }>;
}) {
  const { id, digest } = await searchParams;
  const asked = !!id && !!digest && UUID.test(id) && DIGEST.test(digest);
  const result = asked ? await verifyPrescription(id, digest) : null;
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-10 sm:px-6">
      <PageHeader
        title="Check a prescription"
        description="Pharmacists and patients can confirm that a prescription was issued by a Divish doctor and hasn't been changed."
        className="mb-0"
      />
      <PrescriptionCheckForm />
      {asked ? (
        <Card role="status">
          <CardContent className="flex items-start gap-4">
            {result?.valid ? (
              <>
                <ShieldCheck
                  className="size-8 shrink-0 text-success"
                  aria-hidden
                />
                <div className="flex flex-col gap-1">
                  <p className="text-subtitle font-semibold text-success">
                    Genuine prescription
                  </p>
                  <p className="text-body text-ink">
                    Issued by{" "}
                    {result.doctorName
                      ? titledDoctor(result.doctorName)
                      : "a doctor"}
                    {result.issuedAt
                      ? ` on ${formatDate(result.issuedAt, "date", DEFAULT_TIME_ZONE)}`
                      : ""}
                    {result.version && result.version > 1
                      ? ` (version ${result.version})`
                      : ""}
                    .
                  </p>
                  <p className="text-body-sm text-ink-secondary">
                    {result.inForce === false
                      ? "A newer version replaces this one. Ask the patient for the latest prescription."
                      : "This is the current version."}
                  </p>
                </div>
              </>
            ) : (
              <>
                <ShieldAlert
                  className="size-8 shrink-0 text-danger"
                  aria-hidden
                />
                <div className="flex flex-col gap-1">
                  <p className="text-subtitle font-semibold text-danger">
                    Not confirmed
                  </p>
                  <p className="text-body text-ink-secondary">
                    We couldn&apos;t match this link to a valid prescription.
                    Don&apos;t dispense without checking with the prescribing
                    doctor.
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
