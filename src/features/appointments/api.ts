"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  browserApi,
  listOf,
  newIdempotencyKey,
  unwrapData,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type Consultation = Schema<"Consultation">;
export type ConsultationStatus = Consultation["status"];

export const appointmentKeys = {
  list: (status: ConsultationStatus | undefined, page: number) =>
    [...rootKeys.consultations, "mine", status ?? "all", page] as const,
  detail: (id: string) => [...rootKeys.consultations, "detail", id] as const,
};

export function useMyAppointments(
  status: ConsultationStatus | undefined,
  page: number,
  limit = 20,
) {
  return useQuery({
    queryKey: [...appointmentKeys.list(status, page), limit],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/bookings/my-bookings", {
          params: { query: { page, limit, ...(status ? { status } : {}) } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useAppointment(
  id: string,
  options: { refetchInterval?: number | false } = {},
) {
  return useQuery({
    queryKey: appointmentKeys.detail(id),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/bookings/{id}", {
            params: { path: { id } },
          }),
        )
      ).consultation,
    refetchInterval: options.refetchInterval,
  });
}

function useRefreshAfter() {
  const client = useQueryClient();
  return (consultation: Consultation) => {
    client.setQueryData(appointmentKeys.detail(consultation.id), consultation);
    void client.invalidateQueries({ queryKey: rootKeys.consultations });
    void client.invalidateQueries({ queryKey: rootKeys.availability });
    void client.invalidateQueries({ queryKey: rootKeys.payments });
  };
}

export function useCancelAppointment(id: string) {
  const refresh = useRefreshAfter();
  return useMutation({
    mutationFn: async (cancellationReason: string) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/bookings/{id}/cancel", {
            params: { path: { id } },
            body: { cancellationReason },
          }),
        )
      ).consultation,
    onSuccess: refresh,
  });
}

export function useReschedule(id: string) {
  const refresh = useRefreshAfter();
  return useMutation({
    mutationFn: async ({
      newSlotId,
      key = newIdempotencyKey(),
    }: {
      newSlotId: string;
      key?: string;
    }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/bookings/{id}/reschedule", {
            params: { path: { id } },
            body: { newSlotId },
            headers: { "Idempotency-Key": key },
          }),
        )
      ).consultation,
    onSuccess: refresh,
  });
}

export function usePatientHistory(patientId: string, page: number) {
  return useQuery({
    queryKey: [...rootKeys.consultations, "patient-history", patientId, page],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/doctors/me/patients/{patientId}/history", {
          params: { path: { patientId }, query: { page, limit: 10 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/**
 * Upcoming consultations (confirmed or in progress), soonest first. The API
 * lists a patient's bookings newest first, so all pages of the (short)
 * upcoming list are read and sorted here.
 */
export function useUpcoming(limit = 5) {
  return useQuery({
    queryKey: [...rootKeys.consultations, "upcoming", limit],
    queryFn: async () => {
      const api = browserApi();
      const read = async (status: "SCHEDULED" | "IN_PROGRESS") => {
        const all: Consultation[] = [];
        for (let page = 1; page <= 5; page++) {
          const { items, meta } = await listOf(
            api.GET("/api/v1/bookings/my-bookings", {
              params: { query: { status, page, limit: 50 } },
            }),
          );
          all.push(...items);
          if (page >= meta.totalPages) break;
        }
        return all;
      };
      const [scheduled, live] = await Promise.all([
        read("SCHEDULED"),
        read("IN_PROGRESS"),
      ]);
      const now = Date.now();
      const upcoming = scheduled.filter(
        (c) => new Date(c.scheduledEndTime).getTime() > now,
      );
      return [...live, ...upcoming]
        .sort((a, b) =>
          a.scheduledStartTime.localeCompare(b.scheduledStartTime),
        )
        .slice(0, limit);
    },
    refetchInterval: 60_000,
  });
}
