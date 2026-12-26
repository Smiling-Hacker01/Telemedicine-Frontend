import type { ReactNode } from "react";
import { RoleShell } from "@/layouts/role-shell";
import { currentClaims, requireUser } from "@/lib/session/server";

/**
 * Admin area. Middleware sends an admin whose session isn't two-step
 * verified to /admin/security; the backend also refuses every admin route
 * with MFA_REQUIRED, so the redirect is a convenience, not the protection.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [user, claims] = await Promise.all([
    requireUser("ADMIN"),
    currentClaims(),
  ]);
  return (
    <RoleShell user={user} adminLocked={claims?.mfaVerified !== true}>
      {children}
    </RoleShell>
  );
}
