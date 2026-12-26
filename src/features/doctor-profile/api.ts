"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  browserApi,
  isApiError,
  unwrapData,
  type BodyOf,
  type DataOf,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type OwnDoctor = Schema<"OwnDoctor">;
export type VerificationRequest = DataOf<
  "/api/v1/doctors/me/verification-requests",
  "get"
>["requests"][number];
export type VerificationDraft = BodyOf<
  "/api/v1/doctors/me/verification-requests/{id}",
  "patch"
>;

const keys = {
  profile: [...rootKeys.doctorProfile, "own"] as const,
  requests: [...rootKeys.doctorProfile, "verification-requests"] as const,
  specialties: ["specialties"] as const,
};

/** The doctor's own profile, or null before they have created one. */
export function useOwnDoctorProfile() {
  return useQuery({
    queryKey: keys.profile,
    queryFn: async () => {
      try {
        return (
          await unwrapData(browserApi().GET("/api/v1/doctors/me/profile"))
        ).doctor;
      } catch (error) {
        // The API says so by code before the doctor creates a profile; any
        // other 404 is a real error.
        if (isApiError(error) && error.errorCode === "DOCTOR_PROFILE_REQUIRED")
          return null;
        throw error;
      }
    },
  });
}

export function useCreateDoctorProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: BodyOf<"/api/v1/doctors/profile", "post">) =>
      (await unwrapData(browserApi().POST("/api/v1/doctors/profile", { body })))
        .doctor,
    onSuccess: (doctor) => client.setQueryData(keys.profile, doctor),
  });
}

export function useUpdateDoctorProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: BodyOf<"/api/v1/doctors/me/profile", "patch">) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/doctors/me/profile", { body }),
        )
      ).doctor,
    onSuccess: (doctor) => client.setQueryData(keys.profile, doctor),
  });
}

/** Specialty names offered as suggestions; any other name is still accepted. */
export function useSpecialtyNames() {
  return useQuery({
    queryKey: keys.specialties,
    queryFn: async () =>
      (
        await unwrapData(browserApi().GET("/api/v1/specialties/"))
      ).specialties.map((s) => s.name),
    staleTime: 60 * 60_000,
  });
}

/** The doctor's verification requests, newest first. */
export function useVerificationRequests() {
  return useQuery({
    queryKey: keys.requests,
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/doctors/me/verification-requests"),
        )
      ).requests,
  });
}

function useStoreRequest() {
  const client = useQueryClient();
  return (request: VerificationRequest) =>
    client.setQueryData<VerificationRequest[]>(keys.requests, (list = []) =>
      list.some((r) => r.id === request.id)
        ? list.map((r) => (r.id === request.id ? request : r))
        : [request, ...list],
    );
}

export function useStartVerification() {
  const store = useStoreRequest();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/doctors/me/verification-requests", {
            body: {},
          }),
        )
      ).request,
    onSuccess: store,
  });
}

export function useUpdateVerification(id: string) {
  const store = useStoreRequest();
  return useMutation({
    mutationFn: async (body: VerificationDraft) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/doctors/me/verification-requests/{id}", {
            params: { path: { id } },
            body,
          }),
        )
      ).request,
    onSuccess: store,
  });
}

export function useSubmitVerification(id: string) {
  const store = useStoreRequest();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrapData(
          browserApi().POST(
            "/api/v1/doctors/me/verification-requests/{id}/submit",
            { params: { path: { id } } },
          ),
        )
      ).request,
    onSuccess: (request) => {
      store(request);
      void client.invalidateQueries({ queryKey: keys.requests });
    },
  });
}
