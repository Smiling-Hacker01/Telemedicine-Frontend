"use client";

import { Notice } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { retryHint } from "@/lib/forms";
import { useResendVerification } from "../api";

/** Shown wherever the backend needs a confirmed email (booking, verification requests). */
export function EmailVerificationNotice({
  email,
  reason,
}: {
  email: string;
  reason: string;
}) {
  const resend = useResendVerification();
  return (
    <Notice
      tone="warning"
      title="Confirm your email address"
      action={
        <Button
          variant="secondary"
          size="sm"
          loading={resend.isPending}
          disabled={resend.isSuccess}
          onClick={() =>
            resend.mutate(undefined, {
              onSuccess: () => toast.success(`We sent a new link to ${email}.`),
              onError: (e) => toast.error(retryHint(e) ?? errorMessage(e)),
            })
          }
        >
          {resend.isSuccess ? "Link sent" : "Send the link again"}
        </Button>
      }
    >
      {reason} Open the link we emailed to {email}.
    </Notice>
  );
}
