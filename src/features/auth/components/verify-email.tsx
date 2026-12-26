"use client";

import { CheckCircle2, MailWarning } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { errorMessage } from "@/lib/api";
import { useVerifyEmail } from "../api";
import { linkTokenPattern } from "../schemas";

/** Confirms the email address from the link in the welcome email. */
export function VerifyEmail({ token }: { token: string | null }) {
  const verify = useVerifyEmail();
  const sent = useRef(false);
  const valid = !!token && linkTokenPattern.test(token);

  useEffect(() => {
    if (!valid || sent.current || !token) return;
    sent.current = true;
    verify.mutate(token);
  }, [valid, token, verify]);

  if (valid && (verify.isPending || verify.isIdle)) {
    return (
      <p
        className="flex items-center gap-3 text-body text-ink-secondary"
        role="status"
      >
        <Spinner className="size-5 text-primary" />
        Confirming your email address…
      </p>
    );
  }

  if (verify.isSuccess) {
    return (
      <div className="flex flex-col items-start gap-4" role="status">
        <span className="flex size-11 items-center justify-center rounded-full bg-success-tint text-success">
          <CheckCircle2 className="size-5" aria-hidden />
        </span>
        <p className="text-body text-ink">Your email address is confirmed.</p>
        <Button asChild size="lg">
          <Link href="/sign-in">Continue</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-4" role="alert">
      <span className="flex size-11 items-center justify-center rounded-full bg-warning-tint text-warning">
        <MailWarning className="size-5" aria-hidden />
      </span>
      <p className="text-body text-ink">
        {valid
          ? errorMessage(verify.error)
          : "This confirmation link is incomplete."}{" "}
        Links expire after a while; you can ask for a new one from your account
        settings once you sign in.
      </p>
      <Button asChild variant="secondary">
        <Link href="/settings">Go to settings</Link>
      </Button>
    </div>
  );
}
