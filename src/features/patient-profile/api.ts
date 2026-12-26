"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi, unwrapData, type BodyOf } from "@/lib/api";

const key = ["patient-profile"] as const;

export function usePatientProfile() {
  return useQuery({
    queryKey: key,
    queryFn: async () =>
      (await unwrapData(browserApi().GET("/api/v1/patients/me/profile")))
        .profile,
  });
}

export function useUpdatePatientProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: BodyOf<"/api/v1/patients/me/profile", "patch">) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/patients/me/profile", { body }),
        )
      ).profile,
    onSuccess: (profile) => client.setQueryData(key, profile),
  });
}
