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
  type DataOf,
  type Schema,
} from "@/lib/api";

export type AdminUser = DataOf<"/api/v1/admin/users", "get">[number];
export type AdminDoctor = Schema<"AdminDoctor">;
export type AdminVerification = DataOf<
  "/api/v1/admin/verification-requests/{id}",
  "get"
>["request"];
export type VerificationStatus = AdminVerification["status"];

const keys = {
  users: ["admin", "users"] as const,
  doctors: ["admin", "doctors"] as const,
  verifications: ["admin", "verifications"] as const,
};

type Bool = "true" | "false";

export interface UserFilters {
  q?: string;
  role?: AdminUser["role"];
  active?: Bool;
  locked?: Bool;
  emailVerified?: Bool;
  page: number;
}

export function useAdminUsers(f: UserFilters) {
  return useQuery({
    queryKey: [...keys.users, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/users", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export type UserAction = "activate" | "deactivate" | "unlock";

export function useUserAction(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      action,
      reason,
    }: {
      action: UserAction;
      reason: string;
    }) => {
      const api = browserApi();
      const options = { params: { path: { id } }, body: { reason } };
      const call =
        action === "activate"
          ? api.POST("/api/v1/admin/users/{id}/activate", options)
          : action === "deactivate"
            ? api.POST("/api/v1/admin/users/{id}/deactivate", options)
            : api.POST("/api/v1/admin/users/{id}/unlock", options);
      return (await unwrapData(call)).user;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.users }),
  });
}

export function useResetMfa(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: { reason: string; totpToken: string }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/users/{id}/reset-mfa", {
            params: { path: { id } },
            body,
          }),
        )
      ).user,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.users }),
  });
}

export function useAdminDoctors(f: {
  q?: string;
  verified?: Bool;
  page: number;
}) {
  return useQuery({
    queryKey: [...keys.doctors, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/doctors", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useRevokeVerification(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (reason: string) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/doctors/{id}/revoke-verification", {
            params: { path: { id } },
            body: { reason },
          }),
        )
      ).doctor,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.doctors });
      void client.invalidateQueries({ queryKey: keys.verifications });
    },
  });
}

export function useVerificationQueue(
  status: VerificationStatus,
  page: number,
  doctorId?: string,
) {
  return useQuery({
    queryKey: [...keys.verifications, "list", status, page, doctorId],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/verification-requests", {
          params: { query: { status, page, limit: 20, doctorId } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useVerificationRequest(id: string) {
  return useQuery({
    queryKey: [...keys.verifications, "detail", id],
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/admin/verification-requests/{id}", {
            params: { path: { id } },
          }),
        )
      ).request,
  });
}

function useAfterReview() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: keys.verifications });
    void client.invalidateQueries({ queryKey: keys.doctors });
  };
}

export function useApproveVerification(id: string) {
  const after = useAfterReview();
  return useMutation({
    mutationFn: async (note: string) =>
      (
        await unwrapData(
          browserApi().POST(
            "/api/v1/admin/verification-requests/{id}/approve",
            { params: { path: { id } }, body: note ? { note } : {} },
          ),
        )
      ).request,
    onSuccess: after,
  });
}

export function useRejectVerification(id: string) {
  const after = useAfterReview();
  return useMutation({
    mutationFn: async (reason: string) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/verification-requests/{id}/reject", {
            params: { path: { id } },
            body: { reason },
          }),
        )
      ).request,
    onSuccess: after,
  });
}
