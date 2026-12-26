import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "@/features/auth";
import { loadPage } from "@/lib/navigation";
import { router, visit } from "../utils/navigation";
import { renderApp } from "../utils/render";
import {
  HttpResponse,
  SESSION,
  http,
  problem,
  startMockServer,
} from "../utils/server";

vi.mock("next/navigation", () => import("../utils/navigation"));
vi.mock("@/lib/navigation", () => ({ loadPage: vi.fn(), reloadPage: vi.fn() }));

const server = startMockServer();

async function signIn(
  events: ReturnType<typeof renderApp>["events"],
  email = "rahul.verma@example.com",
  password = "correct horse battery",
) {
  await events.type(screen.getByLabelText(/Email/), email);
  await events.type(screen.getByLabelText(/^Password/), password);
  await events.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("sign in", () => {
  beforeEach(() => {
    visit("/sign-in");
    vi.mocked(loadPage).mockClear();
    router.push.mockClear();
  });

  it("checks the form before sending anything", async () => {
    const post = vi.fn();
    server.use(http.post(`${SESSION}/sign-in`, post));
    const { events } = renderApp(<SignInForm />);
    await events.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText("Enter your email address."),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("sends the user to their home with a full page load", async () => {
    let body: unknown;
    server.use(
      http.post(`${SESSION}/sign-in`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          mfaRequired: false,
          user: { role: "PATIENT" },
          notice: null,
        });
      }),
    );
    const { events } = renderApp(<SignInForm />);
    await signIn(events, "  Rahul.Verma@Example.com ");
    await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/patient"));
    expect(body).toEqual({
      email: "rahul.verma@example.com",
      password: "correct horse battery",
    });
  });

  it("returns to the page the user was going to, but never to another site", async () => {
    server.use(
      http.post(`${SESSION}/sign-in`, () =>
        HttpResponse.json({ mfaRequired: false, user: { role: "DOCTOR" } }),
      ),
    );
    visit("/sign-in?returnTo=%2Fdoctor%2Fschedule");
    const first = renderApp(<SignInForm />);
    await signIn(first.events);
    await vi.waitFor(() =>
      expect(loadPage).toHaveBeenCalledWith("/doctor/schedule"),
    );
    first.unmount();

    visit("/sign-in?returnTo=%2F%2Fevil.example%2Fphish");
    const second = renderApp(<SignInForm />);
    await signIn(second.events);
    await vi.waitFor(() =>
      expect(loadPage).toHaveBeenLastCalledWith("/doctor"),
    );
  });

  it("goes to the two-step step when the account has it on", async () => {
    server.use(
      http.post(`${SESSION}/sign-in`, () =>
        HttpResponse.json({ mfaRequired: true, role: "ADMIN" }),
      ),
    );
    visit("/sign-in?returnTo=%2Fadmin%2Faudit");
    const { events } = renderApp(<SignInForm />);
    await signIn(events, "admin@divish.local");
    await vi.waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/sign-in/two-step?returnTo=%2Fadmin%2Faudit",
      ),
    );
    expect(loadPage).not.toHaveBeenCalled();
  });

  it("shows the backend's message for a wrong password, and doesn't treat it as an expired session", async () => {
    server.use(
      http.post(`${SESSION}/sign-in`, () =>
        problem(401, "INVALID_CREDENTIALS", "The email or password is wrong."),
      ),
    );
    const { events } = renderApp(<SignInForm />);
    await signIn(events, "rahul.verma@example.com", "wrong-password");
    expect(
      await screen.findByText("The email or password is wrong."),
    ).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
  });

  it("says when to try again after too many attempts", async () => {
    server.use(
      http.post(`${SESSION}/sign-in`, () =>
        HttpResponse.json(
          { errorCode: "RATE_LIMITED", detail: "Slow down." },
          { status: 429, headers: { "retry-after": "40" } },
        ),
      ),
    );
    const { events } = renderApp(<SignInForm />);
    await signIn(events);
    expect(
      await screen.findByText("Please try again in 40 seconds."),
    ).toBeInTheDocument();
  });

  it("explains why the user is here after a session ends", () => {
    visit("/sign-in?reason=expired");
    renderApp(<SignInForm />);
    expect(
      screen.getByText("Your session ended. Please sign in again."),
    ).toBeInTheDocument();
  });
});
