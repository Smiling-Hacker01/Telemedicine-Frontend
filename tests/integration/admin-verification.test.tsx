import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VerificationReview } from "@/features/admin-people";
import { router, visit } from "../utils/navigation";
import { renderApp } from "../utils/render";
import { API, http, ok, problem, startMockServer } from "../utils/server";

vi.mock("next/navigation", () => import("../utils/navigation"));

const server = startMockServer();
const ID = "8b0c3f7e-6f1c-4c38-9d0a-2b6f1f0e9a11";
const file = (filename: string) => ({
  id: `f-${filename}`,
  filename,
  contentType: "application/pdf",
  sizeBytes: 2048,
  status: "READY",
});

const request = (over: Record<string, unknown> = {}) => ({
  id: ID,
  doctorId: "d-1",
  status: "SUBMITTED",
  licenseNumber: "AYUR-MH-2019-88329",
  registrationCouncil: "Maharashtra Council of Indian Medicine",
  registrationYear: 2019,
  licenseFile: file("licence.pdf"),
  degreeFile: file("degree.pdf"),
  governmentIdFile: file("id.pdf"),
  rejectionReason: null,
  reviewedAt: null,
  reviewedById: null,
  submittedAt: "2026-12-26T14:29:00.000Z",
  createdAt: "2026-12-26T14:28:00.000Z",
  updatedAt: "2026-12-26T14:29:00.000Z",
  doctor: {
    id: "d-1",
    email: "meera@divish.local",
    firstName: "Meera",
    lastName: "Kapoor",
    isVerified: false,
    currentLicenseNumber: "AYUR-MH-2019-88329",
  },
  ...over,
});

describe("verification review", () => {
  beforeEach(() => {
    visit(`/admin/verifications/${ID}`);
    router.push.mockClear();
  });

  it("approves without a note and returns to the queue", async () => {
    let body: unknown;
    server.use(
      http.get(`${API}/admin/verification-requests/${ID}`, () =>
        ok({ request: request() }),
      ),
      http.post(
        `${API}/admin/verification-requests/${ID}/approve`,
        async ({ request: r }) => {
          body = await r.json();
          return ok({ request: request({ status: "APPROVED" }) });
        },
      ),
    );
    const { events } = renderApp(<VerificationReview id={ID} />);
    expect(
      await screen.findByText("Medical registration certificate"),
    ).toBeInTheDocument();
    await events.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    await events.click(within(dialog).getByRole("button", { name: "Approve" }));
    expect(
      await screen.findByText("Dr Meera Kapoor is now verified."),
    ).toBeInTheDocument();
    expect(body).toEqual({});
    expect(router.push).toHaveBeenCalledWith("/admin/verifications");
  });

  it("blocks approval when the licence changed after the request was sent", async () => {
    server.use(
      http.get(`${API}/admin/verification-requests/${ID}`, () =>
        ok({
          request: request({
            doctor: {
              ...request().doctor,
              currentLicenseNumber: "AYUR-MH-2020-00001",
            },
          }),
        }),
      ),
    );
    renderApp(<VerificationReview id={ID} />);
    expect(
      await screen.findByText("The licence number changed after this was sent"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reject" })).toBeEnabled();
  });

  it("needs a real reason to reject, and sends it", async () => {
    let body: unknown;
    server.use(
      http.get(`${API}/admin/verification-requests/${ID}`, () =>
        ok({ request: request() }),
      ),
      http.post(
        `${API}/admin/verification-requests/${ID}/reject`,
        async ({ request: r }) => {
          body = await r.json();
          return ok({ request: request({ status: "REJECTED" }) });
        },
      ),
    );
    const { events } = renderApp(<VerificationReview id={ID} />);
    await events.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    const reason = within(dialog).getByLabelText(/Reason/);
    await events.type(reason, "Blurry");
    await events.click(within(dialog).getByRole("button", { name: "Reject" }));
    expect(body).toBeUndefined();
    await events.type(
      reason,
      " scan of the degree; please upload a clear copy.",
    );
    await events.click(within(dialog).getByRole("button", { name: "Reject" }));
    await vi.waitFor(() =>
      expect(body).toEqual({
        reason: "Blurry scan of the degree; please upload a clear copy.",
      }),
    );
  });

  it("shows decided requests without review buttons", async () => {
    server.use(
      http.get(`${API}/admin/verification-requests/${ID}`, () =>
        ok({
          request: request({
            status: "REJECTED",
            rejectionReason: "The degree certificate is unreadable.",
          }),
        }),
      ),
    );
    renderApp(<VerificationReview id={ID} />);
    expect(
      await screen.findByText("The degree certificate is unreadable."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("shows a missing request as an error, not an empty page", async () => {
    server.use(
      http.get(`${API}/admin/verification-requests/${ID}`, () =>
        problem(404, "NOT_FOUND", "Verification request not found"),
      ),
    );
    renderApp(<VerificationReview id={ID} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Verification request not found",
    );
  });
});
