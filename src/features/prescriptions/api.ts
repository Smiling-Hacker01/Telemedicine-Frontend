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
  unwrapData,
  type BodyOf,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type Prescription = Schema<"Prescription">;
export type Medication = Prescription["medications"][number];

const keys = {
  mine: (page: number) => [...rootKeys.prescriptions, "mine", page] as const,
  forConsultation: (id: string) =>
    [...rootKeys.prescriptions, "consultation", id] as const,
};

export function useMyPrescriptions(page: number) {
  return useQuery({
    queryKey: keys.mine(page),
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/prescriptions/my", {
          params: { query: { page, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** The current prescription of a consultation and its earlier versions. Null when none was written yet. */
export function useConsultationPrescription(consultationId: string) {
  return useQuery({
    queryKey: keys.forConsultation(consultationId),
    queryFn: async () => {
      try {
        return await unwrapData(
          browserApi().GET(
            "/api/v1/prescriptions/consultation/{consultationId}",
            { params: { path: { consultationId } } },
          ),
        );
      } catch (e) {
        if ((e as { status?: number }).status === 404) return null;
        throw e;
      }
    },
  });
}

function useAfterWrite(consultationId: string) {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({
      queryKey: keys.forConsultation(consultationId),
    });
    void client.invalidateQueries({ queryKey: rootKeys.prescriptions });
    void client.invalidateQueries({ queryKey: rootKeys.consultations });
  };
}

export function useCreatePrescription(consultationId: string) {
  const after = useAfterWrite(consultationId);
  return useMutation({
    mutationFn: async (
      body: Omit<BodyOf<"/api/v1/prescriptions/", "post">, "consultationId">,
    ) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/prescriptions/", {
            body: { ...body, consultationId },
          }),
        )
      ).prescription,
    onSuccess: after,
  });
}

export function useAmendPrescription(consultationId: string) {
  const after = useAfterWrite(consultationId);
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: BodyOf<"/api/v1/prescriptions/{id}/amendments", "post"> & {
      id: string;
    }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/prescriptions/{id}/amendments", {
            params: { path: { id } },
            body,
          }),
        )
      ).prescription,
    onSuccess: after,
  });
}

export function useMedicineSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["medicines", term],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/medicines/", {
            params: { query: { q: term, limit: 8 } },
          }),
        )
      ).medicines,
    enabled: term.length >= 2,
    staleTime: 5 * 60_000,
  });
}

/** The PDF is streamed through the app's proxy, so the session cookie authorises it. */
export function pdfHref(prescriptionId: string): string {
  return `/api/backend/api/v1/prescriptions/${prescriptionId}/pdf`;
}
