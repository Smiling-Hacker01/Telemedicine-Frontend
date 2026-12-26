"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi, listOf, unwrapData } from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export function useAvailableSlots(
  doctorId: string,
  startDate: string,
  endDate: string,
  tz: string,
) {
  return useQuery({
    queryKey: [...rootKeys.availability, doctorId, startDate, endDate, tz],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/availability/", {
          params: {
            query: {
              doctorId,
              startDate,
              endDate,
              tz,
              status: "AVAILABLE",
              limit: 500,
            },
          },
        }),
      ),
    staleTime: 15_000,
  });
}

export function usePublicDoctor(id: string) {
  return useQuery({
    queryKey: ["doctor", id],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/doctors/{id}", {
            params: { path: { id } },
          }),
        )
      ).doctor,
  });
}

export interface CreateBooking {
  slotId: string;
  consultationType: "VIDEO" | "AUDIO" | "CHAT";
  notes?: string;
  idempotencyKey: string;
}

/** Books a slot. The key is generated once per intent, so a retry can never book twice. */
export function useCreateBooking() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ idempotencyKey, ...body }: CreateBooking) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/bookings/", {
            body,
            headers: { "Idempotency-Key": idempotencyKey },
          }),
        )
      ).consultation,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: rootKeys.consultations });
      void client.invalidateQueries({ queryKey: rootKeys.availability });
    },
  });
}
