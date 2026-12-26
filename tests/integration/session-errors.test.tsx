import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuditLog } from "@/features/admin-trust";
import { loadPage } from "@/lib/navigation";
import { visit } from "../utils/navigation";
import { renderApp } from "../utils/render";
import { API, http, problem, startMockServer } from "../utils/server";

vi.mock("next/navigation", () => import("../utils/navigation"));
vi.mock("@/lib/navigation", () => ({ loadPage: vi.fn(), reloadPage: vi.fn() }));

const server = startMockServer();

describe("answers every page handles the same way", () => {
  beforeEach(() => vi.mocked(loadPage).mockClear());

  it("sends the user to sign in when the session has ended, keeping the page to come back to", async () => {
    visit("/admin/audit?outcome=FAILURE");
    server.use(
      http.get(`${API}/admin/audit-logs`, () =>
        problem(401, "UNAUTHORIZED", "Session ended."),
      ),
    );
    renderApp(<AuditLog />);
    await vi.waitFor(() =>
      expect(loadPage).toHaveBeenCalledWith(
        "/sign-in?returnTo=%2Fadmin%2Faudit%3Foutcome%3DFAILURE&reason=expired",
      ),
    );
  });

  it("sends an admin to set up two-step sign-in when the API asks for it", async () => {
    visit("/admin/audit");
    server.use(
      http.get(`${API}/admin/audit-logs`, () =>
        problem(403, "MFA_REQUIRED", "Two-step sign-in is required."),
      ),
    );
    renderApp(<AuditLog />);
    await vi.waitFor(() =>
      expect(loadPage).toHaveBeenCalledWith("/admin/security"),
    );
  });

  it("shows a forbidden answer in place, with no retry button", async () => {
    visit("/admin/audit");
    server.use(
      http.get(`${API}/admin/audit-logs`, () =>
        problem(403, "FORBIDDEN", "You don't have access to this."),
      ),
    );
    renderApp(<AuditLog />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You don't have access to this.",
    );
    expect(screen.queryByRole("button", { name: /Try again/ })).toBeNull();
    expect(loadPage).not.toHaveBeenCalled();
  });

  it("offers a retry for a server failure and shows the reference to quote", async () => {
    visit("/admin/audit");
    server.use(
      http.get(`${API}/admin/audit-logs`, () =>
        Response.json(
          { errorCode: "INTERNAL", detail: "Something broke." },
          { status: 500, headers: { "x-correlation-id": "corr-42" } },
        ),
      ),
    );
    renderApp(<AuditLog />);
    const alert = await screen.findByRole("alert", undefined, {
      timeout: 8000,
    });
    expect(alert).toHaveTextContent("Something broke.");
    expect(alert).toHaveTextContent("corr-42");
    expect(
      screen.getByRole("button", { name: /Try again/ }),
    ).toBeInTheDocument();
  }, 15_000);
});
