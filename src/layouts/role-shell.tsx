import type { ReactNode } from "react";
import type { SessionUser } from "@/lib/session/types";
import { SessionProvider } from "@/lib/session/context";
import { AdminShell } from "./admin-shell";
import { DoctorShell } from "./doctor-shell";
import { PatientShell } from "./patient-shell";

/** The signed-in frame for the user's role, with the user available to every client component. */
export function RoleShell({
  user,
  adminLocked = false,
  children,
}: {
  user: SessionUser;
  /** Admin only: the session hasn't passed two-step sign-in. */
  adminLocked?: boolean;
  children: ReactNode;
}) {
  return (
    <SessionProvider user={user}>
      {user.role === "ADMIN" ? (
        <AdminShell user={user} locked={adminLocked}>
          {children}
        </AdminShell>
      ) : user.role === "DOCTOR" ? (
        <DoctorShell user={user}>{children}</DoctorShell>
      ) : (
        <PatientShell user={user}>{children}</PatientShell>
      )}
    </SessionProvider>
  );
}
