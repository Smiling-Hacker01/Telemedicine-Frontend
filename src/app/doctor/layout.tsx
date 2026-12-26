import type { ReactNode } from "react";
import { RoleShell } from "@/layouts/role-shell";
import { requireUser } from "@/lib/session/server";

export default async function DoctorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser("DOCTOR");
  return <RoleShell user={user}>{children}</RoleShell>;
}
