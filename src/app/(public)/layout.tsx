import type { ReactNode } from "react";
import { PublicShell } from "@/layouts/public-shell";
import { getSessionUser } from "@/lib/session/server";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <PublicShell user={await getSessionUser()}>{children}</PublicShell>;
}
