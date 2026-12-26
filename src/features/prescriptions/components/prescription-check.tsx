"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const LINK = /prescriptions\/verify\/([0-9a-f-]{36})\/([0-9a-f]{64})/i;

/** Takes the link from a prescription's QR code (or its two parts) and checks it. */
export function PrescriptionCheckForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>();
  function submit(e: FormEvent) {
    e.preventDefault();
    const match = value.trim().match(LINK);
    if (!match)
      return setError(
        "Paste the full link from the QR code on the prescription.",
      );
    router.push(
      `/prescriptions/check?id=${match[1]}&digest=${match[2]?.toLowerCase()}`,
    );
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <Field label="Link from the QR code" error={error} className="flex-1">
        {(c) => (
          <Input
            {...c}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="https://…/prescriptions/verify/…"
            inputMode="url"
          />
        )}
      </Field>
      <Button type="submit" size="lg">
        Check
      </Button>
    </form>
  );
}
