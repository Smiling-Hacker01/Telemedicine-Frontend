import type { ReactNode } from "react";
import { RoleShell } from "@/layouts/role-shell";
import { requireUser } from "@/lib/session/server";

/** Pages every signed-in role uses: settings, notifications, the consultation room, email deep links. */
export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser();
  return <RoleShell user={user}>{children}</RoleShell>;
}
