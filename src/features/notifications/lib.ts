import type { Schema } from "@/lib/api";

type Notification = Schema<"Notification">;

/** Where a notification leads. Booking links go through /bookings/:id, which picks the right page for the role. */
export function notificationHref(n: Notification): string | null {
  const data = (n.data ?? {}) as Record<string, unknown>;
  const consultationId =
    typeof data.consultationId === "string" ? data.consultationId : null;
  switch (n.type) {
    case "VERIFICATION_DECISION":
      return "/doctor/profile";
    case "PASSWORD_CHANGED":
      return "/settings";
    default:
      return consultationId ? `/bookings/${consultationId}` : null;
  }
}
