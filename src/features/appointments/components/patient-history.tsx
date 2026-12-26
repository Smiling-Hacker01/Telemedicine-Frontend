"use client";

import { History } from "lucide-react";
import { Pagination } from "@/components/shared/pagination";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "@/components/shared/states";
import { Card } from "@/components/ui/card";
import { useSearchParamsState } from "@/lib/use-search-params-state";
import { usePatientHistory } from "../api";
import { AppointmentRow } from "./appointment-row";

/** A doctor's past and upcoming consultations with one patient. */
export function PatientHistory({ patientId }: { patientId: string }) {
  const url = useSearchParamsState();
  const q = usePatientHistory(patientId, url.page);
  return (
    <Card className="p-1 sm:p-2">
      {q.isPending ? (
        <ListSkeleton rows={4} className="p-2" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.items.length === 0 ? (
        <EmptyState icon={History} title="No visits with this patient" />
      ) : (
        <>
          <ul className="divide-y divide-border">
            {q.data.items.map((c) => (
              <AppointmentRow
                key={c.id}
                c={c}
                viewer="DOCTOR"
                href={`/doctor/appointments/${c.id}`}
              />
            ))}
          </ul>
          <div className="px-3">
            <Pagination
              meta={q.data.meta}
              onPage={(page) => url.set({ page })}
            />
          </div>
        </>
      )}
    </Card>
  );
}
