"use client";

import { BadgeCheck, Bell, Menu, Settings, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PageGlow } from "@/components/shared/decor";
import { Logo } from "@/components/shared/logo";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { doctorNav, type NavItem } from "@/config/navigation";
import { NotificationBell } from "@/features/notifications";
import type { SessionUser } from "@/lib/session/types";
import { AccountMenu, MobileTabBar, NavLink } from "./nav-parts";

const MORE: NavItem[] = [
  ...doctorNav.slice(3),
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

function VerificationState({ user }: { user: SessionUser }) {
  const doctor = user.doctor;
  if (doctor?.isVerified) {
    return (
      <p className="flex items-center gap-2 text-caption text-success">
        <BadgeCheck className="size-4" aria-hidden />
        Verified doctor
      </p>
    );
  }
  return (
    <Link
      href="/doctor/profile"
      className="flex items-start gap-2 rounded-control text-caption text-warning hover:underline"
    >
      <ShieldAlert className="size-4 shrink-0" aria-hidden />
      {doctor
        ? "Not verified yet: patients can't book you"
        : "Finish your profile to start"}
    </Link>
  );
}

/** Doctors: a left rail on desktop; Today, Schedule, Appointments and More on phones. */
export function DoctorShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  return (
    <div className="flex min-h-dvh">
      <PageGlow />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/doctor" className="rounded-control">
            <Logo />
          </Link>
        </div>
        <nav aria-label="Main" className="flex-1 px-3 py-2">
          <ul className="flex flex-col gap-0.5">
            {doctorNav.map((item) => (
              <li key={item.href}>
                <NavLink item={item} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-border px-5 py-4">
          <VerificationState user={user} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <Link href="/doctor" className="rounded-control lg:hidden">
            <Logo compact />
          </Link>
          <div className="min-w-0 flex-1 lg:hidden">
            <VerificationState user={user} />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <AccountMenu user={user} links={[]} />
          </div>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12"
        >
          {children}
        </main>
      </div>
      <MobileTabBar
        items={doctorNav.slice(0, 3)}
        extra={
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11.5px] font-medium text-ink-tertiary">
              <Menu className="size-5" aria-hidden />
              More
            </SheetTrigger>
            <SheetContent side="bottom" title="More">
              <ul className="flex flex-col gap-0.5 pb-4">
                {MORE.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      item={item}
                      onNavigate={() => setMoreOpen(false)}
                    />
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>
        }
      />
    </div>
  );
}
