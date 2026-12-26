"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { browserApi, listOf, unwrapData, type BodyOf } from "@/lib/api";

export const notificationKeys = {
  all: ["notifications"] as const,
  unread: () => [...notificationKeys.all, "unread"] as const,
  list: (page: number, unread: boolean) =>
    [...notificationKeys.all, "list", page, unread] as const,
  preferences: () => [...notificationKeys.all, "preferences"] as const,
};

/** The backend has no push channel, so the count is polled while the tab is visible. */
export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread(),
    queryFn: async () =>
      (await unwrapData(browserApi().GET("/api/v1/notifications/unread-count")))
        .unread,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useNotifications(page: number, unreadOnly: boolean) {
  return useQuery({
    queryKey: notificationKeys.list(page, unreadOnly),
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/notifications/", {
          params: {
            query: {
              page,
              limit: 20,
              ...(unreadOnly ? { unread: "true" as const } : {}),
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrapData(
        browserApi().POST("/api/v1/notifications/{id}/read", {
          params: { path: { id } },
        }),
      ),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      unwrapData(browserApi().POST("/api/v1/notifications/read-all")),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences(),
    queryFn: async () =>
      (await unwrapData(browserApi().GET("/api/v1/notifications/preferences")))
        .preferences,
  });
}

export function useUpdatePreferences() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      body: BodyOf<"/api/v1/notifications/preferences", "patch">,
    ) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/notifications/preferences", { body }),
        )
      ).preferences,
    onSuccess: (prefs) =>
      client.setQueryData(notificationKeys.preferences(), prefs),
  });
}
