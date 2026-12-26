import type { ReactNode } from "react";
import { RoleShell } from "@/layouts/role-shell";
import { requireUser } from "@/lib/session/server";

export default async function PatientLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser("PATIENT");
  return <RoleShell user={user}>{children}</RoleShell>;
}
