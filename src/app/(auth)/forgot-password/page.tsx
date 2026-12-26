import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title="Reset your password"
      description="Enter your email and we'll send you a link to choose a new password."
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}
