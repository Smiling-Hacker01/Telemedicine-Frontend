"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PageGlow } from "@/components/shared/decor";
import { Logo } from "@/components/shared/logo";
import { patientAccountNav, patientNav } from "@/config/navigation";
import { NotificationBell } from "@/features/notifications";
import type { SessionUser } from "@/lib/session/types";
import { AccountMenu, MobileTabBar, NavLink } from "./nav-parts";

/** Patients: a top bar on desktop, four tabs at the bottom on phones. */
export function PatientShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageGlow />
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-4 sm:px-6">
          <Link href="/patient" className="rounded-control">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 lg:block">
            <ul className="flex gap-1">
              {patientNav.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} variant="top" />
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <AccountMenu user={user} links={patientAccountNav} />
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pt-8 lg:pb-12"
      >
        {children}
      </main>
      <MobileTabBar items={patientNav} />
    </div>
  );
}
