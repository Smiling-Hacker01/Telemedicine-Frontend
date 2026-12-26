import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Notice } from "@/components/shared/states";
import { TwoStepSettings } from "@/features/account";
import { currentClaims, requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Two-step sign-in" };

/** The one admin page open before two-step sign-in is set up. */
export default async function AdminSecurityPage() {
  const [user, claims] = await Promise.all([
    requireUser("ADMIN"),
    currentClaims(),
  ]);
  const verified = claims?.mfaVerified === true;
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <PageHeader title="Two-step sign-in" className="mb-1" />
      {verified ? null : (
        <Notice tone="warning" title="Set up two-step sign-in to continue">
          Administrator tools stay locked until this account uses a code from an
          authenticator app. It takes about a minute.
        </Notice>
      )}
      <TwoStepSettings user={user} />
    </div>
  );
}
