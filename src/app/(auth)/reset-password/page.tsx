import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthPage title="Choose a new password">
      <ResetPasswordForm token={token ?? null} />
    </AuthPage>
  );
}
