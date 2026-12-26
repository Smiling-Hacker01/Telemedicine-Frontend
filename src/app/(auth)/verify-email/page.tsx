import type { Metadata } from "next";
import { VerifyEmail } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = {
  title: "Confirm your email",
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthPage title="Confirm your email">
      <VerifyEmail token={token ?? null} />
    </AuthPage>
  );
}
