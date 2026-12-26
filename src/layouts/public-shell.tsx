import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { ROLE_HOME } from "@/lib/session/guard";
import type { SessionUser } from "@/lib/session/types";

const LINKS = [
  { href: "/doctors", label: "Find a doctor" },
  { href: "/prescriptions/check", label: "Check a prescription" },
];

/** Pages anyone can open. Shows the way back to the portal for a signed-in visitor. */
export function PublicShell({
  user,
  children,
}: {
  user: SessionUser | null;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="rounded-control">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="flex h-10 items-center rounded-control px-3 text-body-sm font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <Button asChild size="sm">
                <Link href={ROLE_HOME[user.role]}>Go to my account</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button asChild size="sm" className="max-[380px]:hidden">
                  <Link href="/sign-up">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
        <nav aria-label="Sections" className="border-t border-border md:hidden">
          <ul className="mx-auto flex max-w-[1120px] gap-1 px-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="flex h-11 items-center px-3 text-body-sm font-medium text-ink-secondary hover:text-ink"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 py-8 text-body-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p>
            Not for emergencies: call 112 or visit the nearest hospital.
            Questions?{" "}
            <a
              href={`mailto:${site.supportEmail}`}
              className="font-medium text-primary hover:underline"
            >
              {site.supportEmail}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
