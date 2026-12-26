import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthPage
      title="Sign in"
      description="Welcome back. Use the email you registered with."
    >
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthPage>
  );
}
