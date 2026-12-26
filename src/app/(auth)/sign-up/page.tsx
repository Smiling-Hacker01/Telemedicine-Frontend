import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  return (
    <AuthPage
      title="Create your account"
      description="It takes a minute. You can book as soon as you're done."
    >
      <SignUpForm initialRole={role === "doctor" ? "DOCTOR" : "PATIENT"} />
    </AuthPage>
  );
}
