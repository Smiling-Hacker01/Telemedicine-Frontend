"use client";

import { FilePen, FileText } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DateTime } from "@/components/shared/date-time";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, ListSkeleton, Notice } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { doctorName, fullName } from "@/lib/format";
import { useSessionUser } from "@/lib/session/context";
import { useConsultation } from "../api";
import { canShareFiles, isRoomOpen, opensAt } from "../rules";
import { AttachmentsPanel } from "./attachments-panel";
import { ChatPanel } from "./chat-panel";
import { ClinicalNotes } from "./clinical-notes";
import { DoctorActions } from "./doctor-actions";
import { IntakeSummary } from "./intake";

/**
 * The call needs LiveKit (several hundred kB). Loaded only when a room opens,
 * so pages that merely link here (home, appointment lists) stay light.
 */
const CallStage = dynamic(
  () => import("./call-stage").then((m) => m.CallStage),
  { ssr: false, loading: () => <ListSkeleton rows={2} /> },
);

/** Re-renders once a minute so the open window is re-checked. */
function useMinuteTick() {
  const [, set] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => set((n) => n + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);
}

export function ConsultationRoom({ id }: { id: string }) {
  const user = useSessionUser();
  const query = useConsultation(id);
  useMinuteTick();
  if (query.isPending) return <ListSkeleton rows={4} />;
  if (query.isError)
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const c = query.data;
  const viewer = user.role === "DOCTOR" ? "DOCTOR" : "PATIENT";
  const otherName =
    viewer === "PATIENT"
      ? doctorName(c.doctor)
      : fullName(c.patient, "Patient");
  const open = isRoomOpen(c);
  const hasCall = c.consultationType !== "CHAT";
  const ended =
    c.status === "COMPLETED" ||
    c.status === "CANCELLED" ||
    c.status === "NO_SHOW";
  const back =
    viewer === "PATIENT"
      ? `/patient/appointments/${c.id}`
      : `/doctor/appointments/${c.id}`;

  const call = hasCall ? (
    open ? (
      <CallStage consultationId={c.id} video={c.consultationType === "VIDEO"} />
    ) : (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-card bg-surface-muted p-8 text-center">
        <p className="text-subtitle font-semibold text-ink">
          {ended ? "The call has ended" : "The call isn't open yet"}
        </p>
        {!ended && c.status === "SCHEDULED" ? (
          <p className="text-body-sm text-ink-secondary">
            It opens at <DateTime value={opensAt(c)} style="time" showZone />{" "}
            (10 minutes before the start).
          </p>
        ) : null}
      </div>
    )
  ) : null;

  const side = (
    <>
      <TabsContent value="chat" className="pt-0">
        <ChatPanel
          consultationId={c.id}
          selfId={user.id}
          otherName={otherName}
          live={open}
        />
      </TabsContent>
      <TabsContent value="files" className="pt-0">
        <AttachmentsPanel
          consultationId={c.id}
          selfId={user.id}
          canShare={canShareFiles(c)}
        />
      </TabsContent>
      <TabsContent value="details" className="flex flex-col gap-6 p-4">
        <section className="flex flex-col gap-2">
          <h2 className="text-body-sm font-semibold text-ink">
            Pre-visit form
          </h2>
          <IntakeSummary
            consultationId={c.id}
            hasIntake={c.hasIntake}
            viewer={viewer}
          />
        </section>
        {viewer === "DOCTOR" ? (
          <ClinicalNotes
            key={c.clinicalNotesUpdatedAt ?? "new"}
            consultation={c}
          />
        ) : null}
        {c.notes ? (
          <section>
            <h2 className="text-body-sm font-semibold text-ink">
              Note at booking
            </h2>
            <p className="text-body-sm whitespace-pre-wrap text-ink-secondary">
              {c.notes}
            </p>
          </section>
        ) : null}
      </TabsContent>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={{ href: back, label: "Appointment details" }}
        title={`Consultation with ${otherName}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <DateTime value={c.scheduledStartTime} showZone />{" "}
            <StatusBadge kind="consultation" status={c.status} />
          </span>
        }
        actions={
          <>
            {viewer === "DOCTOR" ? <DoctorActions consultation={c} /> : null}
            {viewer === "DOCTOR" &&
            (c.status === "IN_PROGRESS" || c.status === "COMPLETED") ? (
              <Button asChild variant="secondary">
                <Link href={`/doctor/appointments/${c.id}/prescription`}>
                  <FilePen aria-hidden />
                  {c.hasPrescription ? "Prescription" : "Write prescription"}
                </Link>
              </Button>
            ) : null}
            {viewer === "PATIENT" && c.hasPrescription ? (
              <Button asChild variant="secondary">
                <Link href={`/patient/prescriptions/${c.id}`}>
                  <FileText aria-hidden />
                  Prescription
                </Link>
              </Button>
            ) : null}
          </>
        }
        className="mb-2"
      />
      {c.status === "PENDING_PAYMENT" ? (
        <Notice
          tone="warning"
          title="Not confirmed yet"
          action={
            viewer === "PATIENT" ? (
              <Button asChild size="sm">
                <Link href={`/patient/appointments/${c.id}/pay`}>Pay now</Link>
              </Button>
            ) : undefined
          }
        >
          The consultation opens once it is paid for.
        </Notice>
      ) : null}
      <div
        className={
          hasCall
            ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]"
            : "mx-auto grid w-full max-w-3xl gap-4"
        }
      >
        {call ? <div className="lg:min-h-[560px]">{call}</div> : null}
        <Card className="flex min-h-[480px] flex-col overflow-hidden">
          <Tabs defaultValue="chat" className="flex flex-1 flex-col">
            <TabsList className="px-2" aria-label="Consultation panels">
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="files">Files</TabsTrigger>
              <TabsTrigger value="details">
                {viewer === "DOCTOR" ? "Intake and notes" : "Details"}
              </TabsTrigger>
            </TabsList>
            <div className="flex-1">{side}</div>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
