import { Compass } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center"
    >
      <Logo />
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-ink-tertiary">
        <Compass className="size-6" aria-hidden />
      </span>
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-title-lg font-semibold">
          We couldn&apos;t find that page
        </h1>
        <p className="text-body text-ink-secondary">
          The link may be old, or the page may have moved.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Go to the home page</Link>
      </Button>
    </main>
  );
}
