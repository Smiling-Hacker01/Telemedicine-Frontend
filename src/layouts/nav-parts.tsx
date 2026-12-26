"use client";

import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isActive, type NavItem } from "@/config/navigation";
import { useSignOut } from "@/features/auth";
import { fullName, titledDoctor } from "@/lib/format";
import type { SessionUser } from "@/lib/session/types";
import { cn } from "@/lib/utils";

export function NavLink({
  item,
  variant = "rail",
  onNavigate,
}: {
  item: NavItem;
  variant?: "rail" | "top";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isActive(pathname, item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-control text-body-sm font-medium transition-colors",
        variant === "rail" && "h-10 px-3",
        variant === "top" && "h-10 px-3",
        active
          ? variant === "rail"
            ? "bg-[linear-gradient(90deg,var(--color-primary-tint),transparent)] text-primary shadow-[inset_3px_0_0_var(--color-primary)]"
            : "bg-primary-tint text-primary"
          : "text-ink-secondary hover:bg-surface-muted hover:text-ink",
      )}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {item.label}
    </Link>
  );
}

/** The phone tab bar (fixed to the bottom). */
export function MobileTabBar({
  items,
  extra,
}: {
  items: NavItem[];
  extra?: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11.5px] font-medium",
                  active ? "text-primary" : "text-ink-tertiary",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
        {extra ? <li className="flex-1">{extra}</li> : null}
      </ul>
    </nav>
  );
}

/** Name, quick links and sign out. */
export function AccountMenu({
  user,
  links,
}: {
  user: SessionUser;
  links: NavItem[];
}) {
  const signOut = useSignOut();
  // Doctors are titled once, whether or not the stored first name already says "Dr".
  const person = fullName(user.profile, "");
  const name = !person
    ? user.email
    : user.role === "DOCTOR"
      ? titledDoctor(person)
      : person;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-control p-1 hover:bg-surface-muted">
        <Avatar name={name} size="sm" />
        {/* Named by hidden text, not aria-label: the visible initials are decorative. */}
        <span className="sr-only">Account menu for {name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-body-sm font-semibold text-ink">{name}</span>
          <span className="truncate font-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {links.map((l) => (
          <DropdownMenuItem key={l.href} asChild>
            <Link href={l.href}>
              <l.icon aria-hidden />
              {l.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings aria-hidden />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => signOut.mutate(false)}
          disabled={signOut.isPending}
        >
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
