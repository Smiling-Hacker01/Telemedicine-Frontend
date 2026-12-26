"use client";

import { FilePen, History, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  ClinicalNotes,
  DoctorActions,
  IntakeSummary,
  isRoomOpen,
} from "@/features/consultation";
import { fullName } from "@/lib/format";
import { useAppointment } from "../api";
import { CancelButton } from "./cancel-button";
import { Facts, Section } from "./detail-parts";

export function DoctorAppointment({ id }: { id: string }) {
  const q = useAppointment(id);
  if (q.isPending) return <ListSkeleton rows={4} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data;
  const patient = fullName(c.patient, "Patient");
  const active = c.status === "SCHEDULED" || c.status === "IN_PROGRESS";
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        back={{ href: "/doctor/appointments", label: "Appointments" }}
        title={patient}
        description={<StatusBadge kind="consultation" status={c.status} />}
        actions={
          <>
            <DoctorActions consultation={c} />
            {active ? (
              <Button asChild variant={isRoomOpen(c) ? "primary" : "secondary"}>
                <Link href={`/consultations/${c.id}`}>
                  <MonitorPlay aria-hidden />
                  {isRoomOpen(c) ? "Join consultation" : "Open room"}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      {c.status === "PENDING_PAYMENT" ? (
        <Notice tone="warning">
          The patient hasn&apos;t paid yet. The booking is released if they
          don&apos;t pay in time.
        </Notice>
      ) : null}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-5">
          <Section title="Details">
            <Facts c={c} />
          </Section>
          <Section title="Pre-visit form">
            <IntakeSummary
              consultationId={c.id}
              hasIntake={c.hasIntake}
              viewer="DOCTOR"
            />
          </Section>
          <Section title="Clinical notes">
            <ClinicalNotes
              key={c.clinicalNotesUpdatedAt ?? "new"}
              consultation={c}
            />
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          <Section title="Prescription">
            {c.status === "IN_PROGRESS" || c.status === "COMPLETED" ? (
              <Button
                asChild
                variant={c.hasPrescription ? "secondary" : "primary"}
              >
                <Link href={`/doctor/appointments/${c.id}/prescription`}>
                  <FilePen aria-hidden />
                  {c.hasPrescription ? "View or amend" : "Write prescription"}
                </Link>
              </Button>
            ) : (
              <p className="text-body-sm text-ink-secondary">
                Available once the consultation starts.
              </p>
            )}
          </Section>
          <Section title="Patient">
            <Button asChild variant="secondary">
              <Link href={`/doctor/patients/${c.patientId}`}>
                <History aria-hidden />
                Past visits with you
              </Link>
            </Button>
          </Section>
          {c.status === "PENDING_PAYMENT" || active ? (
            <Section title="Can't make it?">
              <CancelButton consultation={c} viewer="DOCTOR" />
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
