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
  newIdempotencyKey,
  unwrapData,
  type Schema,
} from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type AdminBooking = Schema<"ConsultationSummary">;
export type AdminPayment = Schema<"AdminPaymentRecord">;
export type Dispute = Schema<"Dispute">;
export type DoctorBalance = Schema<"DoctorBalance">;
export type Payout = Schema<"Payout">;

const keys = {
  bookings: ["admin", "bookings"] as const,
  payments: ["admin", "payments"] as const,
  disputes: ["admin", "disputes"] as const,
  payouts: ["admin", "payouts"] as const,
};

export interface BookingFilters {
  status?: AdminBooking["status"];
  doctorId?: string;
  patientId?: string;
  from?: string;
  to?: string;
  page: number;
}

export function useAdminBookings(f: BookingFilters) {
  return useQuery({
    queryKey: [...keys.bookings, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/bookings", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCancelBooking(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (cancellationReason: string) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/bookings/{id}/cancel", {
            params: { path: { id } },
            body: { cancellationReason },
          }),
        )
      ).consultation,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.bookings });
      void client.invalidateQueries({ queryKey: keys.payments });
      void client.invalidateQueries({ queryKey: rootKeys.consultations });
    },
  });
}

export interface PaymentFilters {
  status?: AdminPayment["status"];
  doctorId?: string;
  patientId?: string;
  from?: string;
  to?: string;
  page: number;
}

export function useAdminPayments(f: PaymentFilters) {
  return useQuery({
    queryKey: [...keys.payments, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/payments", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/**
 * Money actions carry an Idempotency-Key. The key is made once per dialog,
 * so a retried click can't refund or record twice.
 */
export function useRefund(paymentId: string, idempotencyKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: { amount?: number; reason: string }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/payments/{id}/refund", {
            params: { path: { id: paymentId } },
            body,
            headers: { "Idempotency-Key": idempotencyKey },
          }),
        )
      ).refund,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.payments });
      void client.invalidateQueries({ queryKey: keys.payouts });
    },
  });
}

export function useRecordDispute(paymentId: string, idempotencyKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      amount: number;
      reason: string;
      respondBy?: string;
    }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/payments/{id}/disputes", {
            params: { path: { id: paymentId } },
            body,
            headers: { "Idempotency-Key": idempotencyKey },
          }),
        )
      ).dispute,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.disputes }),
  });
}

export function useDisputes(f: { status?: Dispute["status"]; page: number }) {
  return useQuery({
    queryKey: [...keys.disputes, f],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/disputes", {
          params: { query: { ...f, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateDispute(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: { status?: Dispute["status"]; note?: string }) =>
      (
        await unwrapData(
          browserApi().PATCH("/api/v1/admin/disputes/{id}", {
            params: { path: { id } },
            body,
          }),
        )
      ).dispute,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.disputes });
      void client.invalidateQueries({ queryKey: keys.payments });
    },
  });
}

export function useBalances(page: number) {
  return useQuery({
    queryKey: [...keys.payouts, "balances", page],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/payouts/balances", {
          params: { query: { page, limit: 20 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePayoutHistory(page: number, doctorId?: string) {
  return useQuery({
    queryKey: [...keys.payouts, "history", page, doctorId],
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/admin/payouts", {
          params: { query: { page, limit: 10, doctorId } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useRecordPayout(idempotencyKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      doctorId: string;
      amount: number;
      reference: string;
    }) =>
      (
        await unwrapData(
          browserApi().POST("/api/v1/admin/payouts", {
            body,
            headers: { "Idempotency-Key": idempotencyKey },
          }),
        )
      ).payout,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.payouts }),
  });
}

export { newIdempotencyKey };
