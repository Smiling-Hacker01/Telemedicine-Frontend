import {
  BadgeCheck,
  Banknote,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileText,
  Gavel,
  Home,
  type LucideIcon,
  MessageSquareText,
  ReceiptIndianRupee,
  ScrollText,
  Search,
  Server,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Active only on an exact match (area homes). */
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Patient: top bar on desktop, the same four as bottom tabs on phones. */
export const patientNav: NavItem[] = [
  { href: "/patient", label: "Home", icon: Home, exact: true },
  { href: "/doctors", label: "Find a doctor", icon: Search },
  { href: "/patient/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/patient/prescriptions", label: "Prescriptions", icon: FileText },
];

export const patientAccountNav: NavItem[] = [
  { href: "/patient/profile", label: "My profile", icon: UserRound },
  { href: "/patient/payments", label: "Payments", icon: ReceiptIndianRupee },
  { href: "/patient/reviews", label: "My reviews", icon: MessageSquareText },
];

/** Doctor: left rail on desktop; the first three plus "More" on phones. */
export const doctorNav: NavItem[] = [
  { href: "/doctor", label: "Today", icon: Home, exact: true },
  { href: "/doctor/schedule", label: "Schedule", icon: CalendarClock },
  { href: "/doctor/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/doctor/earnings", label: "Earnings", icon: Wallet },
  {
    href: "/doctor/profile",
    label: "Profile and verification",
    icon: BadgeCheck,
  },
];

export const adminNav: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Overview", icon: Home, exact: true }],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
      {
        href: "/admin/verifications",
        label: "Verifications",
        icon: BadgeCheck,
      },
    ],
  },
  {
    label: "Clinical",
    items: [
      {
        href: "/admin/appointments",
        label: "Appointments",
        icon: ClipboardList,
      },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/admin/payments", label: "Payments", icon: ReceiptIndianRupee },
      { href: "/admin/disputes", label: "Disputes", icon: Gavel },
      { href: "/admin/payouts", label: "Payouts", icon: Banknote },
    ],
  },
  {
    label: "Trust and safety",
    items: [
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/system", label: "Service status", icon: Server },
      { href: "/admin/security", label: "Two-step sign-in", icon: ShieldCheck },
    ],
  },
];

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
