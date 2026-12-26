import type { Metadata } from "next";
import { Suspense } from "react";
import { TwoStepForm } from "@/features/auth";
import { AuthPage } from "@/layouts/auth-shell";

export const metadata: Metadata = { title: "Two-step sign-in" };

export default function TwoStepPage() {
  return (
    <AuthPage
      title="Confirm it's you"
      description="Your account uses two-step sign-in."
    >
      <Suspense>
        <TwoStepForm />
      </Suspense>
    </AuthPage>
  );
}
