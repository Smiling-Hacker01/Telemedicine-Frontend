import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/session/types";
import { AccountMenu } from "@/layouts/nav-parts";
import { renderApp, testUser } from "../utils/render";

vi.mock("next/navigation", () => import("../utils/navigation"));

function userWith(
  role: SessionUser["role"],
  firstName: string | null,
  lastName: string | null,
): SessionUser {
  return testUser({
    role,
    email: "someone@divish.local",
    profile: { firstName, lastName },
  } as Partial<SessionUser>);
}

async function openMenu(user: SessionUser) {
  const { events } = renderApp(<AccountMenu user={user} links={[]} />, {
    user,
  });
  await events.click(screen.getByRole("button", { name: /Account menu/ }));
  return screen.getByRole("menu");
}

describe("account menu", () => {
  it("titles a doctor once when the stored first name already says Dr.", async () => {
    const menu = await openMenu(userWith("DOCTOR", "Dr. Vaidya", "Sharma"));
    expect(menu).toHaveTextContent("Dr Vaidya Sharma");
    expect(menu).not.toHaveTextContent(/Dr\.?\s+Dr/);
  });

  it("names the menu button with the titled name", () => {
    const user = userWith("DOCTOR", "Dr. Vaidya", "Sharma");
    renderApp(<AccountMenu user={user} links={[]} />, { user });
    expect(
      screen.getByRole("button", { name: "Account menu for Dr Vaidya Sharma" }),
    ).toBeInTheDocument();
  });

  it("titles a doctor whose stored name has no title", async () => {
    const menu = await openMenu(userWith("DOCTOR", "Ananya", "Iyer"));
    expect(menu).toHaveTextContent("Dr Ananya Iyer");
  });

  it("does not title patients", async () => {
    const menu = await openMenu(userWith("PATIENT", "Rahul", "Verma"));
    expect(menu).toHaveTextContent("Rahul Verma");
    expect(menu).not.toHaveTextContent(/Dr /);
  });

  it("falls back to the email address when there is no name", async () => {
    const menu = await openMenu(userWith("DOCTOR", null, null));
    expect(menu).toHaveTextContent("someone@divish.local");
    expect(menu).not.toHaveTextContent(/^Doctor/);
  });
});
