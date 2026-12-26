"use client";

import { FileText } from "lucide-react";
import { DateTime } from "@/components/shared/date-time";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConsultationPrescription } from "../api";
import { PrescriptionView } from "./prescription-view";

/** The prescription of one consultation, with its version history. */
export function ConsultationPrescription({
  consultationId,
}: {
  consultationId: string;
}) {
  const q = useConsultationPrescription(consultationId);
  if (q.isPending) return <ListSkeleton rows={3} />;
  if (q.isError)
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data)
    return (
      <EmptyState
        icon={FileText}
        title="No prescription for this consultation"
        description="The doctor writes it during or after the consultation."
      />
    );
  const { prescription, history } = q.data;
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent>
          <PrescriptionView prescription={prescription} />
        </CardContent>
      </Card>
      {history.length > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Versions</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-2 text-body-sm">
              {history.map((h) => (
                <li key={h.id} className="flex justify-between gap-3">
                  <span>
                    Version {h.version}
                    {h.id === prescription.id ? " (current)" : ""}
                  </span>
                  <DateTime value={h.createdAt} />
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
