"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  browserApi,
  listOf,
  unwrapData,
  type BodyOf,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type Slot = Schema<"Slot">;
export type ScheduleTemplate = Schema<"ScheduleTemplate">;
export type TemplateBody = BodyOf<"/api/v1/availability/templates", "post">;
export type BulkBody = BodyOf<"/api/v1/availability/bulk", "post">;

const keys = {
  slots: (doctorId: string, from: string, to: string, tz: string) =>
    [...rootKeys.availability, "own", doctorId, from, to, tz] as const,
  templates: [...rootKeys.availability, "templates"] as const,
};

/** Statuses shown on the doctor's calendar (removed times are left out). */
const SHOWN = ["AVAILABLE", "HELD", "BOOKED"] as const;

/**
 * The doctor's own slots between two calendar days (inclusive) in `tz`,
 * whether or not the doctor is verified yet. The listing takes one status at
 * a time, so the three shown are read together.
 */
export function useOwnSlots(
  doctorId: string,
  from: string,
  to: string,
  tz: string,
) {
  return useQuery({
    queryKey: keys.slots(doctorId, from, to, tz),
    queryFn: async () => {
      const api = browserApi();
      const pages = await Promise.all(
        SHOWN.map((status) =>
          listOf(
            api.GET("/api/v1/availability/mine", {
              params: {
                query: {
                  status,
                  startDate: from,
                  endDate: to,
                  tz,
                  limit: 500,
                },
              },
            }),
          ),
        ),
      );
      return pages
        .flatMap((p) => p.items)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    },
    refetchInterval: 60_000,
  });
}

function useRefreshSlots() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: rootKeys.availability });
}

export function useAddSlot() {
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: async (body: BodyOf<"/api/v1/availability/", "post">) =>
      (await unwrapData(browserApi().POST("/api/v1/availability/", { body })))
        .slot,
    onSuccess: refresh,
  });
}

export function useAddSlots() {
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: async (body: BulkBody) =>
      unwrapData(browserApi().POST("/api/v1/availability/bulk", { body })),
    onSuccess: refresh,
  });
}

export function useRemoveSlot() {
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await unwrapData(
          browserApi().DELETE("/api/v1/availability/{id}", {
            params: { path: { id } },
          }),
        )
      ).slot,
    onSuccess: refresh,
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: keys.templates,
    queryFn: async () =>
      (await unwrapData(browserApi().GET("/api/v1/availability/templates")))
        .templates,
  });
}

export function useSaveTemplate(id?: string) {
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: async (body: TemplateBody) =>
      id
        ? unwrapData(
            browserApi().PATCH("/api/v1/availability/templates/{id}", {
              params: { path: { id } },
              body,
            }),
          )
        : unwrapData(
            browserApi().POST("/api/v1/availability/templates", { body }),
          ),
    onSuccess: refresh,
  });
}

export function useDeleteTemplate() {
  const refresh = useRefreshSlots();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrapData(
        browserApi().DELETE("/api/v1/availability/templates/{id}", {
          params: { path: { id } },
        }),
      ),
    onSuccess: refresh,
  });
}
