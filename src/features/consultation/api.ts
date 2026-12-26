"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi, unwrapData, type BodyOf, type Schema } from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type Consultation = Schema<"Consultation">;

export const roomKeys = {
  consultation: (id: string) =>
    [...rootKeys.consultations, "room", id] as const,
  attachments: (id: string) =>
    [...rootKeys.consultations, "attachments", id] as const,
  intake: (id: string) => [...rootKeys.consultations, "intake", id] as const,
};

export function useConsultation(id: string) {
  return useQuery({
    queryKey: roomKeys.consultation(id),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/consultations/{id}", {
            params: { path: { id } },
          }),
        )
      ).consultation,
    // Status changes arrive over the chat socket too; this is the fallback.
    refetchInterval: 30_000,
  });
}

function useRefresh(id: string) {
  const client = useQueryClient();
  return (c?: Consultation) => {
    if (c) client.setQueryData(roomKeys.consultation(id), c);
    void client.invalidateQueries({ queryKey: rootKeys.consultations });
  };
}

export function useRoomToken(id: string) {
  return useMutation({
    mutationFn: async () =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/consultations/{id}/room-token", {
            params: { path: { id } },
          }),
        )
      ).room,
  });
}

export function useChangeStatus(id: string) {
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: async (body: {
      status: "IN_PROGRESS" | "COMPLETED" | "NO_SHOW" | "CANCELLED";
      cancellationReason?: string;
    }) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/consultations/{id}/status", {
            params: { path: { id } },
            body,
          }),
        )
      ).consultation,
    onSuccess: refresh,
  });
}

export function useSaveNotes(id: string) {
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: async (clinicalNotes: string) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/consultations/{id}/notes", {
            params: { path: { id } },
            body: { clinicalNotes },
          }),
        )
      ).consultation,
    onSuccess: refresh,
  });
}

export function useAttachments(id: string, enabled = true) {
  return useQuery({
    queryKey: roomKeys.attachments(id),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/consultations/{id}/attachments", {
            params: { path: { id } },
          }),
        )
      ).attachments,
    enabled,
  });
}

export function useAddAttachment(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (fileId: string) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/consultations/{id}/attachments", {
            params: { path: { id } },
            body: { fileId },
          }),
        )
      ).attachment,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: roomKeys.attachments(id) }),
  });
}

export async function openAttachment(id: string, attachmentId: string) {
  const { download } = await unwrapData(
    browserApi().GET(
      "/api/v1/consultations/{id}/attachments/{attachmentId}/download",
      { params: { path: { id, attachmentId } } },
    ),
  );
  window.open(download.url, "_blank", "noopener,noreferrer");
}

export function useIntake(id: string, enabled: boolean) {
  return useQuery({
    queryKey: roomKeys.intake(id),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/consultations/{id}/intake", {
            params: { path: { id } },
          }),
        )
      ).intake,
    enabled,
  });
}

export function useSubmitIntake(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      body: BodyOf<"/api/v1/consultations/{id}/intake", "post">,
    ) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/consultations/{id}/intake", {
            params: { path: { id } },
            body,
          }),
        )
      ).intake,
    onSuccess: (intake) => {
      client.setQueryData(roomKeys.intake(id), intake);
      void client.invalidateQueries({ queryKey: rootKeys.consultations });
    },
  });
}
