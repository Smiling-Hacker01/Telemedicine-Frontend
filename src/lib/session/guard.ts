import type { AccessClaims, Role } from "./claims";

/** Where middleware sends a request. Pure, so every rule is unit-tested. */
export type RouteDecision =
  | { kind: "next" }
  | { kind: "redirect"; to: string }
  | { kind: "sign-in"; returnTo: string };

export const ROLE_HOME: Record<Role, string> = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  ADMIN: "/admin",
};

/** Admins who haven't completed two-step sign-in may only enrol. */
export const ADMIN_MFA_SETUP = "/admin/security";

const AREAS: ReadonlyArray<[prefix: string, role: Role]> = [
  ["/patient", "PATIENT"],
  ["/doctor", "DOCTOR"],
  ["/admin", "ADMIN"],
];

/** Pages any signed-in user may open (they adapt to the role). */
const SIGNED_IN = [
  "/settings",
  "/notifications",
  "/consultations",
  "/bookings",
];

/** Pages for signed-out visitors; a signed-in user goes home instead. */
const GUEST_ONLY = ["/sign-in", "/sign-up", "/forgot-password"];

const within = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`);

export function decideRoute(
  pathname: string,
  search: string,
  claims: AccessClaims | null,
): RouteDecision {
  const area = AREAS.find(([prefix]) => within(pathname, prefix));
  const needsSession =
    area !== undefined || SIGNED_IN.some((p) => within(pathname, p));

  if (!claims) {
    return needsSession
      ? { kind: "sign-in", returnTo: `${pathname}${search}` }
      : { kind: "next" };
  }

  if (
    GUEST_ONLY.some((p) => within(pathname, p)) &&
    !within(pathname, "/sign-in/two-step")
  ) {
    return { kind: "redirect", to: ROLE_HOME[claims.role] };
  }

  if (area && area[1] !== claims.role) {
    return { kind: "redirect", to: ROLE_HOME[claims.role] };
  }

  if (
    claims.role === "ADMIN" &&
    !claims.mfaVerified &&
    within(pathname, "/admin") &&
    !within(pathname, ADMIN_MFA_SETUP)
  ) {
    return { kind: "redirect", to: ADMIN_MFA_SETUP };
  }

  return { kind: "next" };
}

/** Only same-site relative paths are accepted as a place to return to. */
export function safeReturnTo(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  )
    return fallback;
  return value;
}
