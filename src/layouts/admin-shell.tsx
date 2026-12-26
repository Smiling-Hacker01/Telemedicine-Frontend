"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { PageGlow } from "@/components/shared/decor";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { adminNav } from "@/config/navigation";
import { NotificationBell } from "@/features/notifications";
import { ADMIN_MFA_SETUP } from "@/lib/session/guard";
import type { SessionUser } from "@/lib/session/types";
import { AccountMenu, NavLink } from "./nav-parts";

function AdminNav({
  locked,
  onNavigate,
}: {
  locked: boolean;
  onNavigate?: () => void;
}) {
  // Before two-step sign-in is set up, every other admin page would only redirect here.
  const groups = locked
    ? adminNav
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => i.href === ADMIN_MFA_SETUP),
        }))
        .filter((g) => g.items.length > 0)
    : adminNav;
  return (
    <nav aria-label="Admin" className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-caption text-ink-tertiary">
            {group.label}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Admins: a grouped sidebar on desktop, a menu sheet on smaller screens. Denser type.
 * `locked`: the session isn't two-step verified yet, so the backend refuses
 * every admin call; only the enrolment page is offered.
 */
export function AdminShell({
  user,
  locked,
  children,
}: {
  user: SessionUser;
  locked: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div className="flex min-h-dvh text-body-sm">
      <PageGlow />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface lg:flex">
        <div className="flex h-14 items-center px-4">
          <Link
            href={locked ? ADMIN_MFA_SETUP : "/admin"}
            className="rounded-control"
          >
            <Logo />
          </Link>
        </div>
        <div className="px-2 py-3">
          <AdminNav locked={locked} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open menu"
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" title="Divish admin">
              <AdminNav locked={locked} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="text-caption text-ink-tertiary max-lg:hidden">
            Administration
          </span>
          <Link
            href={locked ? ADMIN_MFA_SETUP : "/admin"}
            className="rounded-control lg:hidden"
          >
            <Logo compact />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            {locked ? null : <NotificationBell />}
            <AccountMenu user={user} links={[]} />
          </div>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
