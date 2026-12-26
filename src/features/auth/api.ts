"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { browserApi, sessionRequest, unwrapData, type Schema } from "@/lib/api";
import type { Role } from "@/lib/session/types";
import { loadPage } from "@/lib/navigation";

type SessionUser = Schema<"SessionUser">;

export type SignInResult =
  | { mfaRequired: true; role: Role | null }
  | { mfaRequired: false; user: SessionUser; notice: string | null };

export function useSignIn() {
  return useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      sessionRequest<SignInResult>("sign-in", body),
    meta: { handlesAuthErrors: true },
  });
}

export function useTwoStep() {
  return useMutation({
    mutationFn: (body: { totpToken: string } | { recoveryCode: string }) =>
      sessionRequest<{
        user: SessionUser;
        remainingRecoveryCodes: number | null;
      }>("two-step", body),
    meta: { handlesAuthErrors: true },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (body: {
      role: "PATIENT" | "DOCTOR";
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      password: string;
    }) => sessionRequest<{ user: SessionUser }>("sign-up", body),
    meta: { handlesAuthErrors: true },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) =>
      unwrapData(
        browserApi().POST("/api/v1/auth/forgot-password", { body: { email } }),
      ),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (body: { token: string; newPassword: string }) =>
      unwrapData(browserApi().POST("/api/v1/auth/reset-password", { body })),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) =>
      unwrapData(
        browserApi().POST("/api/v1/auth/verify-email", { body: { token } }),
      ),
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: () =>
      unwrapData(browserApi().POST("/api/v1/auth/verify-email/resend")),
  });
}

/** Signs out (here or everywhere), drops every cached answer and leaves the signed-in area. */
export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (everywhere: boolean = false) =>
      sessionRequest<void>(everywhere ? "sign-out-everywhere" : "sign-out"),
    onSettled: () => {
      client.clear();
      loadPage("/sign-in?reason=signed-out");
    },
  });
}

export function useMfaSetup() {
  return useMutation({
    mutationFn: (totpToken?: string) =>
      unwrapData(
        browserApi().POST("/api/v1/auth/mfa/setup", {
          body: totpToken ? { totpToken } : {},
        }),
      ),
  });
}

export function useConfirmMfa() {
  return useMutation({
    mutationFn: (token: string) =>
      sessionRequest<{ mfaEnabled: boolean; recoveryCodes: string[] }>(
        "mfa-enrolment",
        { token },
      ),
    meta: { handlesAuthErrors: true },
  });
}

export function useDisableMfa() {
  return useMutation({
    mutationFn: (body: { password: string; totpToken: string }) =>
      unwrapData(browserApi().POST("/api/v1/auth/mfa/disable", { body })),
    meta: { handlesAuthErrors: true },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      sessionRequest<{ changed: true }>("password", body),
    meta: { handlesAuthErrors: true },
  });
}
