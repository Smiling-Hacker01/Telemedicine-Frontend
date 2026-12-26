"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** The body of a route segment's error boundary. Never shows internals; offers a retry. */
export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const unavailable =
    error.name === "SessionUnavailableError" ||
    /couldn't reach/i.test(error.message);
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-tint text-danger">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h1 className="text-title font-semibold">
        {unavailable ? "The service is unreachable" : "Something went wrong"}
      </h1>
      <p className="text-body text-ink-secondary">
        {unavailable
          ? "We couldn't reach Divish Telemedicine just now. Your data is safe; please try again in a moment."
          : "This page hit a problem. Trying again usually helps."}
      </p>
      {error.digest ? (
        <p className="text-caption text-ink-tertiary">
          Reference <span className="font-mono">{error.digest}</span>
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="secondary">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
