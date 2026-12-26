"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Download, KeyRound } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { errorMessage } from "@/lib/api";
import { applyApiErrors } from "@/lib/forms";
import { useConfirmMfa, useMfaSetup } from "../api";
import { totpSchema } from "../schemas";

interface MfaEnrolmentProps {
  /** Re-enrolling while two-step sign-in is on needs a code from the current app. */
  alreadyEnabled: boolean;
  onDone: () => void;
}

/** Turns on two-step sign-in: scan, confirm with a code, keep the recovery codes. */
export function MfaEnrolment({ alreadyEnabled, onDone }: MfaEnrolmentProps) {
  const setup = useMfaSetup();
  const confirm = useConfirmMfa();
  const [qr, setQr] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const currentCode = useForm<{ code: string }>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: "" },
  });
  const newCode = useForm<{ code: string }>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: "" },
  });

  const secret = setup.data;
  useEffect(() => {
    if (!secret?.uri) return;
    let cancelled = false;
    QRCode.toString(secret.uri, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#17211F", light: "#FFFFFF" },
    })
      .then((svg) => !cancelled && setQr(svg))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [secret?.uri]);

  const requestSecret = async (code?: string) => {
    setFormError(null);
    try {
      await setup.mutateAsync(code);
    } catch (error) {
      setFormError(applyApiErrors(error, currentCode.setError, ["code"]));
    }
  };
  // A first enrolment has no code field, so there is nothing to validate.
  const startSetup = alreadyEnabled
    ? currentCode.handleSubmit(({ code }) => requestSecret(code))
    : (event: FormEvent) => {
        event.preventDefault();
        void requestSecret();
      };

  const finish = newCode.handleSubmit(async ({ code }) => {
    setFormError(null);
    try {
      const result = await confirm.mutateAsync(code);
      setCodes(result.recoveryCodes);
    } catch (error) {
      newCode.setValue("code", "");
      setFormError(errorMessage(error));
    }
  });

  if (codes) {
    const text = codes.join("\n");
    return (
      <div className="flex flex-col gap-4">
        <p className="text-body text-ink">
          Two-step sign-in is on. Keep these recovery codes somewhere safe: each
          one lets you sign in once if you lose your phone. They won&apos;t be
          shown again.
        </p>
        <ul
          className="grid grid-cols-2 gap-2 rounded-card border border-border bg-surface-muted p-4 font-mono text-body-sm"
          aria-label="Recovery codes"
        >
          {codes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              navigator.clipboard.writeText(text).then(
                () => toast.success("Recovery codes copied."),
                () =>
                  toast.error(
                    "Couldn't copy. Select the codes and copy them instead.",
                  ),
              )
            }
          >
            <Copy aria-hidden />
            Copy
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([`Divish Telemedicine recovery codes\n\n${text}\n`], {
                  type: "text/plain",
                }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "divish-recovery-codes.txt";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download aria-hidden />
            Download
          </Button>
        </div>
        <Button size="lg" onClick={onDone}>
          I&apos;ve saved them
        </Button>
      </div>
    );
  }

  if (!secret) {
    return (
      <form onSubmit={startSetup} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />
        <p className="text-body text-ink-secondary">
          You&apos;ll need an authenticator app such as Google Authenticator,
          Microsoft Authenticator or 1Password.
        </p>
        {alreadyEnabled ? (
          <Field
            label="Code from your current authenticator app"
            error={currentCode.formState.errors.code?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="font-mono tracking-[0.3em]"
                {...currentCode.register("code")}
              />
            )}
          </Field>
        ) : null}
        <Button
          type="submit"
          size="lg"
          loading={setup.isPending}
          className="self-start"
        >
          <KeyRound aria-hidden />
          {alreadyEnabled ? "Set up a new app" : "Start setup"}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={finish} noValidate className="flex flex-col gap-5">
      <FormError message={formError} />
      <ol className="flex list-decimal flex-col gap-4 pl-5 text-body text-ink">
        <li>
          Scan this code with your authenticator app.
          <div className="mt-3 flex flex-wrap items-start gap-4">
            {qr ? (
              <div
                className="size-44 rounded-card border border-border bg-white p-2"
                role="img"
                aria-label="QR code for your authenticator app"
                dangerouslySetInnerHTML={{ __html: qr }}
              />
            ) : null}
            <div className="flex max-w-xs flex-col gap-1 text-body-sm text-ink-secondary">
              Can&apos;t scan? Enter this key instead:
              <code className="rounded-control bg-surface-muted px-2 py-1 font-mono text-body-sm break-all text-ink">
                {secret.secret}
              </code>
            </div>
          </div>
        </li>
        <li>
          Enter the 6-digit code the app shows.
          <Field
            label="Code"
            className="mt-2 max-w-60"
            error={newCode.formState.errors.code?.message}
            required
          >
            {(c) => (
              <Input
                {...c}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="font-mono tracking-[0.3em]"
                {...newCode.register("code")}
              />
            )}
          </Field>
        </li>
      </ol>
      <Button
        type="submit"
        size="lg"
        loading={confirm.isPending}
        className="self-start"
      >
        Turn on two-step sign-in
      </Button>
    </form>
  );
}
