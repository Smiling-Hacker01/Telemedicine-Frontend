"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { browserApi, listOf, unwrapData, type Schema } from "@/lib/api";
import { rootKeys } from "@/lib/query-keys";

export type PaymentStatus = Schema<"ConsultationPayment">["status"];

export const paymentKeys = {
  forConsultation: (id: string) =>
    [...rootKeys.payments, "consultation", id] as const,
  invoice: (id: string) => [...rootKeys.payments, "invoice", id] as const,
  mine: (page: number, status?: string) =>
    [...rootKeys.payments, "mine", page, status ?? "all"] as const,
};

export function useInitiatePayment() {
  return useMutation({
    mutationFn: async (consultationId: string) =>
      (await unwrapData(
        browserApi().POST("/api/v1/payments/initiate", {
          body: { consultationId },
        }),
      )) as Schema<"InitiatedPayment">,
  });
}

/** The payment for a consultation. Polls while a result is pending (the provider reports by webhook). */
export function usePayment(
  consultationId: string,
  { poll }: { poll: boolean },
) {
  return useQuery({
    queryKey: paymentKeys.forConsultation(consultationId),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET("/api/v1/payments/consultation/{consultationId}", {
            params: { path: { consultationId } },
          }),
        )
      ).payment,
    refetchInterval: poll ? 2000 : false,
    retry: (count, error) =>
      count < 2 && (error as { status?: number }).status !== 404,
  });
}

/** Test mode only: tells the mock provider how the payment ended. */
export function useSandboxComplete() {
  return useMutation({
    mutationFn: ({
      paymentId,
      outcome,
    }: {
      paymentId: string;
      outcome: "success" | "failure";
    }) =>
      unwrapData(
        browserApi().POST("/api/v1/payments/sandbox/{id}/complete", {
          params: { path: { id: paymentId } },
          body:
            outcome === "failure"
              ? { outcome, failureReason: "Declined in test mode" }
              : { outcome },
        }),
      ),
  });
}

export function useMyPayments(page: number, status?: PaymentStatus) {
  return useQuery({
    queryKey: paymentKeys.mine(page, status),
    queryFn: () =>
      listOf(
        browserApi().GET("/api/v1/payments/my", {
          params: { query: { page, limit: 20, ...(status ? { status } : {}) } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(consultationId: string, enabled: boolean) {
  return useQuery({
    queryKey: paymentKeys.invoice(consultationId),
    queryFn: async () =>
      (
        await unwrapData(
          browserApi().GET(
            "/api/v1/payments/consultation/{consultationId}/invoice",
            { params: { path: { consultationId } } },
          ),
        )
      ).invoice,
    enabled,
    // The invoice PDF is produced shortly after payment.
    retry: (count, error) =>
      count < 5 &&
      (error as { errorCode?: string }).errorCode === "INVOICE_NOT_READY",
    retryDelay: 3000,
    staleTime: 60_000,
  });
}

export function useInvalidatePayments() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: rootKeys.payments });
    void client.invalidateQueries({ queryKey: rootKeys.consultations });
  };
}
