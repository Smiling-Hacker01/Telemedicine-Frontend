import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import type { SessionUser } from "@/lib/session/types";
import { AppProviders } from "@/providers/app-providers";
import { SessionProvider } from "@/lib/session/context";

export const testUser = (over: Partial<SessionUser> = {}): SessionUser =>
  ({
    id: "11111111-1111-4111-8111-111111111111",
    email: "admin@divish.local",
    role: "ADMIN",
    firstName: "System",
    lastName: "Administrator",
    mfaEnabled: true,
    emailVerified: true,
    ...over,
  }) as SessionUser;

/** Renders with the app's real providers (query cache, toasts) and a signed-in user. */
export function renderApp(
  ui: ReactElement,
  options: { user?: SessionUser } & RenderOptions = {},
) {
  const { user = testUser(), ...rest } = options;
  return {
    events: userEvent.setup(),
    ...render(
      <AppProviders>
        <SessionProvider user={user}>{ui}</SessionProvider>
      </AppProviders>,
      rest,
    ),
  };
}
