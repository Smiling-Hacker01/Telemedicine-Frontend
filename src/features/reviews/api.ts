"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { browserApi, listOf, unwrapData, type Schema } from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type MyReview = Schema<"MyReview">;

export function useMyReviews(page: number, limit = 20) {
  return useQuery({
    queryKey: [...rootKeys.reviews, "mine", page, limit],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/reviews/mine", {
          params: { query: { page, limit } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** The patient's review of one consultation, if any (searched in their reviews). */
export function useReviewFor(consultationId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...rootKeys.reviews, "for", consultationId],
    queryFn: async () => {
      for (let page = 1; page <= 20; page++) {
        const { items, meta } = await listOf(
          browserApi().GET("/api/v1/reviews/mine", {
            params: { query: { page, limit: 50 } },
          }),
        );
        const found = items.find((r) => r.consultationId === consultationId);
        if (found) return found;
        if (page >= meta.totalPages) break;
      }
      return null;
    },
    enabled,
  });
}

export function useSaveReview(consultationId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      rating,
      comment,
    }: {
      id?: string;
      rating: number;
      comment: string;
    }) => {
      if (id) {
        return (
          await unwrapData(
            browserApi().PATCH("/api/v1/reviews/{id}", {
              params: { path: { id } },
              body: { rating, comment: comment || null },
            }),
          )
        ).review;
      }
      return (
        await unwrapData(
          browserApi().POST("/api/v1/consultations/{id}/review", {
            params: { path: { id: consultationId } },
            body: { rating, ...(comment ? { comment } : {}) },
          }),
        )
      ).review;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: rootKeys.reviews }),
  });
}
