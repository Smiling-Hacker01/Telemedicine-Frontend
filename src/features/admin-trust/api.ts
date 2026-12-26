"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  BROWSER_API_BASE,
  browserApi,
  listOf,
  unwrapData,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type AdminReview = Schema<"AdminReview">;
export type AuditEntry = Schema<"AuditLog">;

const keys = {
  reviews: ["admin", "reviews"] as const,
  audit: ["admin", "audit"] as const,
};

export function useAdminReviews(f: {
  hidden?: "true" | "false";
  rating?: number;
  doctorId?: string;
  page: number;
}) {
  return useQuery({
    queryKey: [...keys.reviews, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/reviews", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useModerateReview(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      change: { hide: true; reason: string } | { hide: false },
    ) =>
      (
        await unwrapData(
          change.hide
            ? browserApi().POST("/api/v1/admin/reviews/{id}/hide", {
                params: { path: { id } },
                body: { reason: change.reason },
              })
            : browserApi().POST("/api/v1/admin/reviews/{id}/unhide", {
                params: { path: { id } },
              }),
        )
      ).review,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.reviews });
      void client.invalidateQueries({ queryKey: rootKeys.reviews });
    },
  });
}

export interface AuditFilters {
  action?: string;
  resourceType?: string;
  actorId?: string;
  outcome?: AuditEntry["outcome"];
  from?: string;
  to?: string;
  page: number;
}

export function useAuditLog(f: AuditFilters) {
  return useQuery({
    queryKey: [...keys.audit, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/audit-logs", {
          params: { query: { ...f, limit: 50 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** A link that downloads the matching entries as CSV, streamed through the proxy. */
export function auditExportHref(
  f: Omit<AuditFilters, "page"> & { from: string; to: string },
): string {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) query.set(k, String(v));
  return `${BROWSER_API_BASE}/api/v1/admin/audit-logs/export?${query.toString()}`;
}
