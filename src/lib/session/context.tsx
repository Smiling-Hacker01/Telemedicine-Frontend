"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SessionUser } from "./types";

const SessionContext = createContext<SessionUser | null>(null);

/**
 * The signed-in user, read once on the server by the area's layout and
 * shared with client components. Session infrastructure, so features may use it.
 */
export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={user}>{children}</SessionContext.Provider>
  );
}

export function useSessionUser(): SessionUser {
  const user = useContext(SessionContext);
  if (!user)
    throw new Error("useSessionUser must be used inside a signed-in area.");
  return user;
}

/** For components that also render for visitors. */
export function useOptionalSessionUser(): SessionUser | null {
  return useContext(SessionContext);
}
